import assert from 'node:assert/strict';
import { PrismaClient } from '../src/generated/prisma/index.js';

// Explicit opt-in script. All writes use newly created owners inside one rollback.
// Never run migrations, read existing users, or delete existing resources here.
const db = new PrismaClient();
const rollback = new Error('ROLLBACK_SMOKE');
let verified = false;
try {
  await db.$transaction(async tx => {
    const owner = await tx.user.create({ data: {} });
    const other = await tx.user.create({ data: {} });
    const task = await tx.task.create({ data: { ownerId: owner.id, title: 'Prueba transaccional', category: 'Compras', dueOn: '2027-01-15', plannedOn: '2027-01-02' } });
    const saved = await tx.task.findFirstOrThrow({ where: { id: task.id, ownerId: owner.id } });
    assert.equal(saved.category, 'Compras');
    assert.equal(saved.dueOn, '2027-01-15');
    assert.equal((await tx.task.updateMany({ where: { id: task.id, ownerId: other.id }, data: { title: 'No debe cambiar' } })).count, 0);
    assert.equal((await tx.task.deleteMany({ where: { id: task.id, ownerId: other.id } })).count, 0);
    await tx.task.updateMany({ where: { id: task.id, ownerId: owner.id }, data: { plannedOn: '2027-01-03' } });
    const moved = await tx.task.findUniqueOrThrow({ where: { id: task.id } });
    assert.equal(moved.plannedOn, '2027-01-03');
    assert.equal(moved.dueOn, saved.dueOn);
    const { id, createdAt, updatedAt, completedAt, ...copy } = moved;
    const duplicate = await tx.task.create({ data: { ...copy, status: 'OPEN', completedAt: null } });
    assert.notEqual(duplicate.id, id);
    assert.equal(duplicate.dueOn, saved.dueOn);
    await tx.user.delete({ where: { id: owner.id } });
    assert.equal(await tx.task.count({ where: { ownerId: owner.id } }), 0);
    verified = true;
    throw rollback;
  }, { maxWait: 10_000, timeout: 25_000 });
} catch (error) {
  if (error !== rollback) { console.error('Prueba PostgreSQL falló:', error.code ?? error.name); process.exitCode = 1; }
} finally {
  await db.$disconnect();
}
if (verified && !process.exitCode) console.log('OK: persistencia, aislamiento, reprogramación, duplicación y cascada verificadas en PostgreSQL; transacción revertida sin conservar datos de prueba.');
