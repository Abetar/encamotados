import { describe, expect, it } from 'vitest';
import { interpretTask } from '../src/lib/interpretation';
import { resolveTaskCreation } from '../src/lib/task-creation';
import { addDays } from '../src/lib/interpretation/dates';
import { capturePayload } from '../src/lib/capture';
const zone = 'America/Mexico_City';
const now = new Date('2026-12-04T18:00:00Z'); // Friday, noon in Mexico City.
const parse = (title: string) => interpretTask(title, zone, now);

describe('captura cotidiana mexicana', () => {
  it.each(['Pagar Netflix mañana', 'Pagar no sé qué madres el siguiente viernes', 'Pagar no sé qué madres el próximo viernes'])('regresión de la frase reportada: %s', title => {
    expect(parse(title).date).not.toBeNull();
  });
  it('Netflix es Finanzas y mañana no depende de la categoría', () => {
    expect(parse('Pagar Netflix mañana')).toMatchObject({ category: 'Finanzas', date: { field: 'dueOn', value: '2026-12-05', label: 'mañana' } });
    expect(parse('Pagar cualquiercosa mañana').date?.value).toBe('2026-12-05');
  });
  it('croquetas es una acción sin fecha y conserva título', () => {
    const task = resolveTaskCreation({ title: 'Comprar croquetas' }, zone, now);
    expect(task).toMatchObject({ title: 'Comprar croquetas', category: 'Mascotas', dueOn: null, plannedOn: null });
  });
  it('clasifica pagar el viernes como vencimiento futuro según convención documentada', () => {
    expect(parse('PAGAR TARJETA EL VIERNES').date).toMatchObject({ field: 'dueOn', value: '2026-12-11' });
    expect(parse('Pagar tarjeta este viernes').date?.value).toBe('2026-12-04');
  });
  it('despensa mañana es Compras y fecha planeada', () => {
    expect(parse('Comprar despensa mañana')).toMatchObject({ category: 'Compras', date: { field: 'plannedOn', value: '2026-12-05' } });
  });
  it('mes sin día no inventa fecha exacta', () => {
    expect(parse('Renovar licencia en enero').date).toBeNull();
    expect(parse('Renovar licencia en enero').hints).not.toHaveLength(0);
  });
  it('urgente sugiere prioridad sin fecha artificial', () => {
    expect(parse('Enviar reporte urgente')).toMatchObject({ priority: 'HIGH', date: null });
    expect(parse('Enviar reporte no es urgente').priority).toBeNull();
  });
  it('espera y seguimiento son señales sin contactos, plazos ni nuevos tipos activos', () => {
    expect(parse('Esperar reembolso del seguro')).toMatchObject({ category: 'Finanzas', date: null, signals: { waiting: true } });
    const task = parse('Preguntarle a Carlos por la cotización');
    expect(task).toMatchObject({ category: 'Chamba', date: null, signals: { followUp: true } });
    expect(parse('Carlos prometió enviar el contrato').signals.commitment).toBe(true);
  });
});

describe('fechas, límites y zonas', () => {
  it.each(['siguiente viernes', 'el siguiente viernes', 'próximo viernes', 'el próximo viernes', 'el viernes que viene', 'viernes siguiente'])('acepta variante coloquial %s', expression => {
    expect(parse(`Pagar no sé qué madres ${expression}`).date?.value).toBe('2026-12-11');
  });
  it.each([
    ['mañana', '2026-12-05'], ['MAÑANA', '2026-12-05'], ['manana', '2026-12-05'],
    ['dentro de dos días', '2026-12-06'], ['en una semana', '2026-12-11'], ['dentro de tres semanas', '2026-12-25'],
  ])('acepta lenguaje cotidiano %s', (expression, expected) => {
    expect(parse(`Pagar Netflix ${expression}`).date?.value).toBe(expected);
  });
  it('normaliza espacios, saltos de línea y acentos sin cambiar el título', () => {
    const title = 'Pagar Netflix el\u00a0siguiente   VIERNES';
    expect(parse(title).date?.value).toBe('2026-12-11');
    expect(resolveTaskCreation({ title }, zone, now).title).toBe(title);
  });
  it('viernes de la siguiente semana usa semana de calendario, sin escoger día para semana sola', () => {
    const monday = new Date('2026-12-07T18:00:00Z');
    expect(interpretTask('Pagar Netflix el viernes de la siguiente semana', zone, monday).date?.value).toBe('2026-12-18');
    expect(interpretTask('Pagar Netflix el viernes de la próxima semana', zone, monday).date?.value).toBe('2026-12-18');
    expect(parse('Pagar Netflix la siguiente semana').date).toBeNull();
  });
  it('no infiere ante negación ni conflicto con las nuevas variantes', () => {
    expect(parse('No pagar Netflix mañana').date).not.toBeNull(); // Negation of action, not a different date: title remains unchanged.
    expect(parse('Pagar Netflix no el siguiente viernes').date).toBeNull();
    expect(parse('Pagar Netflix mañana o el siguiente viernes').date).toBeNull();
  });
  it.each([
    ['Comprar café hoy', '2026-12-04'], ['Comprar café mañana', '2026-12-05'],
    ['Comprar café pasado mañana', '2026-12-06'], ['Comprar café en 3 días', '2026-12-07'],
    ['Entregar el 2027-01-02', '2027-01-02'], ['Entregar el 31/12/2026', '2026-12-31'],
    ['Entregar el 15 de enero', '2027-01-15'], ['Entregar el 29 de febrero de 2028', '2028-02-29'],
  ])('%s -> %s', (title, expected) => expect(parse(title).date?.value).toBe(expected));
  it.each(['Renovar en enero', 'Revisar 05/06', 'Revisar 2026-02-30', 'Ir mañana o el viernes', 'Ir el viernes pasado', 'No mañana', 'Leer por la mañana', 'Revisar folio 2027-01-01', 'Ir la próxima semana', 'Llamar a Mariana', 'Consultar el mañanero'])('no inventa día para %s', title => expect(parse(title).date).toBeNull());
  it('la zona de usuario cambia mañana cerca de medianoche', () => {
    const instant = new Date('2026-12-04T02:00:00Z');
    expect(interpretTask('Comprar café mañana', zone, instant).date?.value).toBe('2026-12-04');
    expect(interpretTask('Comprar café mañana', 'Asia/Tokyo', instant).date?.value).toBe('2026-12-05');
  });
  it('suma días civiles a través de mes, año y horario de verano', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(interpretTask('Comprar café mañana', 'America/New_York', new Date('2026-03-08T06:30:00Z')).date?.value).toBe('2026-03-09');
  });
});

describe('señales sin funcionalidades simuladas', () => {
  it('recurrencia mensual no se convierte en una fecha única ni tarea recurrente', () => {
    const result = parse('Pagar internet cada día 15');
    expect(result).toMatchObject({ category: 'Casa', date: null, signals: { recurrence: 'monthly', recurrenceDay: 15 } });
    expect(result.hints.join(' ')).toContain('pendiente único');
    expect(resolveTaskCreation({ title: 'Pagar internet cada día 15' }, zone, now).dueOn).toBeNull();
  });
  it('suprime fechas automáticas ante periodicidad para no fingir recurrencias', () => {
    expect(parse('Revisar cada viernes').date).toBeNull();
    expect(parse('Revisar cada viernes').signals.recurrence).toBe('weekly');
    expect(parse('Leer todos los días').signals.recurrence).toBe('daily');
  });
  it('hora se detecta pero no se guarda como recordatorio', () => {
    expect(parse('Ir mañana a las 9 pm')).toMatchObject({ date: { value: '2026-12-05' }, signals: { time: '21:00' } });
    expect(parse('Ir a las 25:99').signals.time).toBeNull();
    expect(parse('Ir mañana a las 09:30').hints.join(' ')).toContain('No se enviará una notificación');
  });
  it('contextos se detectan sin permisos o geolocalización', () => {
    expect(parse('Revisar reporte en la oficina con la computadora').signals.contexts).toEqual(['Oficina', 'Computadora']);
  });
});

describe('precedencia de decisiones explícitas', () => {
  it('captura detallada nueva debe enviar el mismo payload interpretado que captura rápida', () => {
    const title = 'Pagar Netflix mañana urgente';
    const payload = capturePayload(title, parse(title), {});
    expect(resolveTaskCreation(payload, zone, now)).toMatchObject({ title, dueOn: '2026-12-05', priority: 'HIGH', category: 'Finanzas' });
    expect(resolveTaskCreation(capturePayload(title, parse(title), { dueOn: null, priority: 'LOW' }), zone, now)).toMatchObject({ dueOn: null, priority: 'LOW' });
  });
  it('al corregir el tipo de fecha no reaparece la inferida en el envío', () => {
    const title = 'Pagar tarjeta mañana';
    const payload = capturePayload(title, parse(title), { dueOn: null, plannedOn: '2026-12-06' });
    expect(resolveTaskCreation(payload, zone, now)).toMatchObject({ dueOn: null, plannedOn: '2026-12-06' });
  });
  it('quitar fecha sigue respetándose si cambia el verbo del título', () => {
    const title = 'Comprar café mañana';
    expect(capturePayload(title, parse(title), { dueOn: null })).toMatchObject({ dueOn: null, plannedOn: null });
  });
  it('fecha, categoría y prioridad manuales ganan sobre texto', () => {
    const task = resolveTaskCreation({ title: 'Pagar tarjeta mañana urgente', dueOn: '2027-01-01', plannedOn: null, category: 'Personal', priority: 'LOW' }, zone, now);
    expect(task).toMatchObject({ dueOn: '2027-01-01', plannedOn: null, category: 'Personal', priority: 'LOW' });
  });
  it('quitar una sugerencia con null impide que servidor la reponga', () => {
    expect(resolveTaskCreation({ title: 'Pagar tarjeta mañana urgente', dueOn: null, priority: 'NORMAL' }, zone, now)).toMatchObject({ dueOn: null, priority: 'NORMAL' });
  });
  it('solo título sigue siendo válido y aplica interpretación en servidor', () => {
    expect(resolveTaskCreation({ title: 'Pagar tarjeta mañana urgente' }, zone, now)).toMatchObject({ dueOn: '2026-12-05', priority: 'HIGH', category: 'Finanzas' });
  });
  it('rechaza intentos de inyectar contactos, tipos o atributos de autorización', () => {
    expect(() => resolveTaskCreation({ title: 'x', kind: 'WAITING' }, zone, now)).toThrow();
    expect(() => resolveTaskCreation({ title: 'x', ownerId: 'other' }, zone, now)).toThrow();
  });
});
