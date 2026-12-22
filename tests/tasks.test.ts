import { describe, expect, it } from 'vitest';
import { dateOnly, selectTasks, taskInput, taskPatch, todayIn, type TaskDTO } from '../src/lib/tasks';
const base: TaskDTO = { id: 'one', title: 'Preparar cotización', description: '', status: 'OPEN', priority: 'NORMAL', category: 'Chamba', dueOn: null, plannedOn: null, estimateMinutes: null };
describe('captura y validación', () => {
  it('requiere solo título y normaliza espacios', () => { expect(taskInput.parse({ title: '  Comprar café  ' })).toMatchObject({ title: 'Comprar café', category: 'Compras', dueOn: null }); });
  it('rechaza escalamiento de propietario y campos no autorizados', () => { expect(taskInput.safeParse({ title: 'x', ownerId: 'other' }).success).toBe(false); expect(taskPatch.safeParse({ ownerId: 'other' }).success).toBe(false); });
  it('rechaza fechas inexistentes, límites y cambios vacíos', () => { expect(dateOnly.safeParse('2026-02-30').success).toBe(false); expect(dateOnly.safeParse('2028-02-29').success).toBe(true); expect(taskInput.safeParse({ title: 'x', estimateMinutes: -1 }).success).toBe(false); expect(taskPatch.safeParse({}).success).toBe(false); });
  it('un parche de estado no sobrescribe otros campos', () => { expect(taskPatch.parse({ status: 'DONE' })).toEqual({ status: 'DONE' }); });
});
describe('fechas y organización', () => {
  it('muestra prioridad alta primero y después la creación reciente', () => {
    const old = { ...base, id: 'old', priority: 'HIGH' as const, dueOn: '2026-01-01', createdAt: '2026-12-10T12:00:00.000Z' };
    const recent = { ...base, id: 'recent', createdAt: '2026-12-11T12:00:00.000Z' };
    expect(selectTasks([old, recent], 'all', '2026-12-11').map(task => task.id)).toEqual(['old', 'recent']);
  });
  it('conserva recientes dentro de cada prioridad sin mutar el origen', () => {
    const tasks = [{ ...base, id: 'a', priority: 'HIGH' as const, createdAt: '2026-12-10' }, { ...base, id: 'b', createdAt: '2026-12-12' }, { ...base, id: 'c', priority: 'HIGH' as const, createdAt: '2026-12-11' }];
    expect(selectTasks(tasks, 'all', '2026-12-12').map(task => task.id)).toEqual(['c', 'a', 'b']);
    expect(tasks.map(task => task.id)).toEqual(['a', 'b', 'c']);
  });
  it('calcula hoy por zona, sin depender del servidor', () => { const instant = new Date('2026-12-04T02:00:00Z'); expect(todayIn('America/Mexico_City', instant)).toBe('2026-12-03'); expect(todayIn('Asia/Tokyo', instant)).toBe('2026-12-04'); });
  it('fecha planeada de hoy no implica vencimiento atrasado', () => { const task = { ...base, plannedOn: '2026-12-03' }; expect(selectTasks([task], 'today', '2026-12-03')).toHaveLength(1); expect(selectTasks([task], 'overdue', '2026-12-03')).toHaveLength(0); });
  it('excluye resueltos del trabajo abierto y encuentra por categoría', () => { const done = { ...base, id: 'two', status: 'DONE' as const, dueOn: '2026-01-01' }; expect(selectTasks([base, done], 'all', '2026-12-03', 'chamba')).toHaveLength(1); expect(selectTasks([done], 'overdue', '2026-12-03')).toHaveLength(0); expect(selectTasks([done], 'resolved', '2026-12-03')).toHaveLength(1); });
});
