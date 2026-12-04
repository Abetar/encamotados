import { describe, expect, it } from 'vitest';
import { runCapture } from '../src/lib/capture-engine';
import { reminderIntent } from '../src/lib/timing';
const now = new Date('2026-12-04T18:00:00Z');
const parse = (text: string, source: 'text' | 'dictation' = 'text') => runCapture({ text, source, timezone: 'America/Mexico_City', now });
describe('conversaciones mexicanas', () => {
  it('separa el segundo dictado real antes de resolver las fechas de cada acción', () => {
    const text = 'tengo dos pendientes el día de mañana necesito facturarle a glassmore y para el siguiente lunes tengo que mandar la cotización a este nuevo cliente';
    const result = parse(text, 'dictation');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates[0]).toMatchObject({ title: 'Facturarle a glassmore', category: 'Finanzas', plannedOn: '2026-12-05', dueOn: null, warnings: [] });
    expect(result.candidates[1]).toMatchObject({ title: 'Mandar la cotización a este nuevo cliente', category: 'Chamba', plannedOn: '2026-12-07', dueOn: null, warnings: [] });
    expect(result.originalText).toBe(text);
  });
  it.each(['para el siguiente lunes', 'para el próximo lunes', 'para el lunes que viene', 'el lunes de la siguiente semana'])('admite un prefijo temporal antes de un infinitivo nuevo: %s', prefix => {
    const result = parse(`Mañana necesito ensamblar el estante y ${prefix} tengo que digitalizar los recibos`);
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates.map(task => task.plannedOn)).toEqual(['2026-12-05', '2026-12-07']);
    expect(result.candidates.map(task => task.title)).toEqual(['Ensamblar el estante', 'Digitalizar los recibos']);
  });
  it('no divide un complemento de finalidad o destinatario como acción independiente', () => {
    expect(parse('Comprar pan y leche para preparar el desayuno').candidates).toHaveLength(1);
    expect(parse('Facturarle a Ana y al cliente para enviar el recibo mañana').candidates).toHaveLength(1);
  });
  it('conserva las dos acciones del dictado real y distingue el límite', () => {
    const text = 'tengo dos pendientes el primero realizar una facturación para glasmory para el día de mañana a las 7 y cobrar a los proveedores para máximo el día lunes';
    const result = parse(text, 'dictation');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates[0]).toMatchObject({ title: 'Realizar una facturación para glasmory (a las 7)', category: 'Finanzas', plannedOn: '2026-12-05', dueOn: null });
    expect(result.candidates[0].timing?.plannedTime).toBeUndefined();
    expect(result.candidates[0].warnings.join(' ')).toContain('am/pm');
    expect(result.candidates[1]).toMatchObject({ title: 'Cobrar a los proveedores', category: 'Finanzas', dueOn: '2026-12-07', plannedOn: null });
    expect(result.originalText).toBe(text);
    expect(result.requiresReview).toBe(true);
  });
  it('separa una enumeración hablada sin conjunción', () => {
    const result = parse('Tengo dos pendientes el primero facturar para el cliente mañana el segundo es enviar el contrato el lunes');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates[0]).toMatchObject({ title: 'Facturar para el cliente', plannedOn: '2026-12-05' });
    expect(result.candidates[1]).toMatchObject({ title: 'Enviar el contrato', plannedOn: '2026-12-07' });
  });
  it('no propaga un plazo final ni elimina destinatarios al limpiar conectores', () => {
    const result = parse('Realizar una factura para el cliente mañana a las 19 y enviar el reporte como máximo el día lunes');
    expect(result.candidates[0]).toMatchObject({ title: 'Realizar una factura para el cliente', plannedOn: '2026-12-05', dueOn: null, timing: { plannedTime: '19:00' } });
    expect(result.candidates[1]).toMatchObject({ title: 'Enviar el reporte', dueOn: '2026-12-07', plannedOn: null });
  });
  it('reconoce infinitivos nuevos en posiciones de acción sin ampliar el diccionario', () => {
    const result = parse('Tengo dos pendientes el primero ensamblar el estante mañana y digitalizar los recibos el lunes');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates.map(task => task.title)).toEqual(['Ensamblar el estante', 'Digitalizar los recibos']);
    expect(parse('Comprar pan y leche').candidates).toHaveLength(1);
    expect(parse('El taller').candidates).toHaveLength(0);
    expect(result.requiresReview).toBe(true);
  });
  it('advierte si un fragmento separado no pudo convertirse en acción', () => {
    const result = parse('Lo del mueble; pagar internet mañana');
    expect(result.candidates).toHaveLength(1);
    expect(result.notices.join(' ')).toContain('Lo del mueble');
    expect(result.requiresReview).toBe(true);
  });
  it('distingue máximo como cantidad y como plazo antes o después de una fecha', () => {
    expect(parse('Comprar máximo tres libros mañana').candidates[0]).toMatchObject({ title: 'Comprar máximo tres libros', plannedOn: '2026-12-05', dueOn: null });
    expect(parse('Enviar el reporte el lunes como máximo').candidates[0]).toMatchObject({ title: 'Enviar el reporte', dueOn: '2026-12-07', plannedOn: null });
    expect(parse('Tengo que armar el estante mañana y necesito digitalizar los recibos el lunes').candidates).toHaveLength(2);
  });
  it('separa conversación principal y deja las cinco ambiguas', () => {
    const result = parse('Oye, tengo que cobrarle a Juan hoy a más tardar a las seis de la tarde, y también acuérdate que mañana a las cinco tengo que pagar la tarjeta de crédito.');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates[0]).toMatchObject({ title: 'Cobrarle a Juan', category: 'Finanzas', dueOn: '2026-12-04', timing: { dueTime: '18:00', dueRelation: 'BEFORE' } });
    expect(result.candidates[1]).toMatchObject({ category: 'Finanzas', plannedOn: '2026-12-05', timing: { reminderRequested: true } });
    expect(result.candidates[1].timing?.plannedTime).toBeUndefined();
    expect(result.candidates[1].warnings.join(' ')).toContain('am/pm');
    expect(result.requiresReview).toBe(true);
  });
  it('comparte solo contexto temporal anterior a todas las acciones', () => {
    const result = parse('Mañana tengo que comprar croquetas y pagar el internet.');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates.map(task => task.plannedOn)).toEqual(['2026-12-05', '2026-12-05']);
  });
  it('no comparte fechas entre oraciones independientes', () => {
    const result = parse('Mañana comprar croquetas y pagar internet. Revisar una idea.');
    expect(result.candidates[2].plannedOn).toBeNull();
    expect(result.candidates[2].dueOn).toBeNull();
  });
  it('maneja corrección dictada sin comas y muletilla interna', () => {
    expect(parse('Tengo que enviar el reporte mañana no mejor el lunes').candidates[0].plannedOn).toBe('2026-12-07');
    expect(parse('Pagar el, este, internet mañana').candidates[0].title).toBe('Pagar el internet');
  });
  it('no convierte una afirmación en una tarea ni borra un mes ambiguo', () => {
    expect(parse('Tengo alergia').candidates).toHaveLength(0);
    const task = parse('Renovar licencia en enero').candidates[0];
    expect(task.title).toContain('en enero'); expect(task.dueOn).toBeNull();
  });
  it('fecha al final de una acción no se propaga hacia atrás', () => {
    const result = parse('Comprar croquetas y pagar internet mañana');
    expect(result.candidates[0].plannedOn).toBeNull();
    expect(result.candidates[1].plannedOn).toBe('2026-12-05');
  });
  it('corrige fecha sin crear otra acción', () => {
    const result = parse('Tengo que enviar el reporte mañana, no, mejor el lunes.');
    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0]).toMatchObject({ title: 'Enviar el reporte', plannedOn: '2026-12-07' });
  });
  it('descarta acciones ya hechas o claramente canceladas', () => {
    expect(parse('Ya pagué la tarjeta, pero me falta pagar la luz.').candidates.map(task => task.title)).toEqual(['Pagar la luz']);
    expect(parse('Ya no tengo que pagar internet').candidates).toHaveLength(0);
    expect(parse('No pagar internet').candidates).toHaveLength(0);
  });
  it('conserva condición sin afirmar que puede comprobarla', () => {
    const task = parse('Si el viernes no me han depositado el reembolso, recuérdame preguntar.').candidates[0];
    expect(task.title).toBe('Preguntar');
    expect(task.timing?.condition).toContain('no me han depositado');
    expect(reminderIntent(task)).toMatchObject({ state: 'UNSCHEDULED', conditional: true });
  });
  it('separa acciones sin convertir cada y en un corte', () => {
    expect(parse('Comprarle comida al perro y llevar el carro al taller.').candidates).toHaveLength(2);
    expect(parse('Comprar pan y leche').candidates).toHaveLength(1);
    expect(parse('Comprar pan y leche y pagar internet').candidates).toHaveLength(2);
  });
  it('preserva recurrencia como expresión no activa', () => {
    const task = parse('Recuérdame pagar el internet cada día 15.').candidates[0];
    expect(task.timing).toMatchObject({ recurrenceText: 'cada día 15.', reminderRequested: true });
    expect(task.dueOn).toBeNull();
    expect(task.warnings.join(' ')).toContain('no se ejecuta');
  });
  it('un pendiente sencillo escrito conserva flujo rápido y dictado siempre revisa', () => {
    expect(parse('Comprar croquetas').requiresReview).toBe(false);
    expect(parse('Comprar croquetas', 'dictation').requiresReview).toBe(true);
  });
  it('acepta capturas breves incompletas pero no declaraciones obvias', () => {
    expect(parse('Dentista').candidates).toHaveLength(1);
    expect(parse('Estoy muy contento').candidates).toHaveLength(0);
    expect(parse('Hoy es viernes').candidates).toHaveLength(0);
  });
  it('soporta dictado sin puntuación y diferentes fechas por acción', () => {
    const result = parse('oye tengo que llamar a Ana hoy y también tengo que enviar el reporte mañana');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates.map(task => task.plannedOn)).toEqual(['2026-12-04', '2026-12-05']);
  });
  it('no pierde texto original de revisión', () => {
    const text = 'Oye, tengo que llamar a Ana mañana.';
    expect(parse(text).originalText).toBe(text);
  });
  it('no programa recordatorio de una tarea completada', () => expect(reminderIntent({ status: 'DONE', dueOn: '2026-12-05', plannedOn: null, timing: { timezone: 'America/Mexico_City', dueTime: '18:00', reminderRequested: true } })).toBeNull());
});
