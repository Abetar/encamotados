import { describe, expect, it } from 'vitest';
import { runCapture } from '../src/lib/capture-engine';
import { taskInput } from '../src/lib/tasks';
import { formatTaskTime, inferredTiming } from '../src/lib/timing';
import { interpretTask } from '../src/lib/interpretation';

const now = new Date('2026-12-05T18:00:00Z');
const timezone = 'America/Mexico_City';
const parse = (text: string) => runCapture({ text, source: 'dictation', timezone, now });

describe('acciones consecutivas y aproximación temporal', () => {
  it('separa el dictado coloquial exacto sin dividir mandarle facturar', () => {
    const text = 'tengo tres pendientes el primero cobrarle a Carlos botello para alrededor de las 3 de la tarde del día de hoy mandarle facturar a Ulises alrededor de las 7 de la tarde de mañana así como también hacer la despensa para hoy';
    const result = parse(text);
    expect(result.candidates).toHaveLength(3);
    expect(result.candidates[0]).toMatchObject({ title: 'Cobrarle a Carlos botello', plannedOn: '2026-12-05', timing: { plannedTime: '15:00', plannedTimeApproximate: true } });
    expect(result.candidates[1]).toMatchObject({ title: 'Mandarle facturar a Ulises', plannedOn: '2026-12-06', timing: { plannedTime: '19:00', plannedTimeApproximate: true } });
    expect(result.candidates[2]).toMatchObject({ title: 'Hacer la despensa', plannedOn: '2026-12-05' });
    expect(result.candidates[2].timing?.plannedTime).toBeUndefined();
    expect(result.originalText).toBe(text);
    expect(result.notices).toEqual([]);
    expect(result.requiresReview).toBe(true);
  });
  it.each([
    ['Comprar los boletos para hoy recoger el paquete mañana', ['Comprar los boletos', 'Recoger el paquete']],
    ['Digitalizar los recibos hoy enviar el contrato mañana', ['Digitalizar los recibos', 'Enviar el contrato']],
    ['Llamar a Ana mañana comprar despensa el lunes', ['Llamar a Ana', 'Comprar despensa']],
  ])('infiere corte tras contexto temporal completo: %s', (text, titles) => expect(parse(text).candidates.map(task => task.title)).toEqual(titles));
  it('separa tres acciones sin ningún conector cuando cada una tiene su contexto temporal', () => {
    const result = parse('Tengo tres pendientes cobrar a Carlos hoy facturar a Ulises mañana hacer la despensa el lunes');
    expect(result.candidates).toHaveLength(3);
    expect(result.candidates.map(task => task.plannedOn)).toEqual(['2026-12-05', '2026-12-06', '2026-12-07']);
    expect(result.notices).toEqual([]);
  });
  it('mantiene revisión y aviso de cantidad si no hay evidencia para cortar con seguridad', () => {
    const result = parse('Tengo dos pendientes revisar el reporte llamar a Ana');
    expect(result.notices.join(' ')).toContain('Mencionaste 2 pendientes y detectamos 1');
    expect(result.requiresReview).toBe(true);
  });
  it.each([
    'Mandarle facturar a Ulises mañana',
    'Pedirle a Ana hoy enviar el reporte mañana',
    'Comprar boletos para viajar mañana',
    'Ayudar a Carlos a preparar el reporte mañana',
    'Revisar el documento "Cobrar hoy facturar mañana"',
  ])('conserva cadenas verbales, finalidad y citas: %s', text => expect(parse(text).candidates).toHaveLength(1));
  it.each(['alrededor de las', 'cerca de las', 'aproximadamente a las', 'como a las', 'más o menos a las'])('preserva aproximación: %s', prefix => {
    const task = parse(`Llamar a Ana mañana ${prefix} 7 de la tarde`).candidates[0];
    expect(task).toMatchObject({ title: 'Llamar a Ana', timing: { plannedTime: '19:00', plannedTimeApproximate: true } });
    expect(taskInput.parse({ title: task.title, timing: task.timing }).timing).toMatchObject({ plannedTimeApproximate: true });
    expect(taskInput.safeParse({ title: task.title, timing: { ...task.timing, plannedTimeApproximate: 'true' } }).success).toBe(false);
    expect(formatTaskTime(task.timing, 'plannedTime')).toBe('19:00 aprox.');
  });
  it('una hora aproximada sin periodo sigue siendo ambigua', () => {
    const task = parse('Llamar a Ana mañana alrededor de las 7').candidates[0];
    expect(task.timing?.plannedTime).toBeUndefined();
    expect(task.timing?.plannedTimeApproximate).toBe(true);
    expect(task.title).toContain('alrededor de las 7');
    expect(task.warnings.join(' ')).toContain('am/pm');
  });
  it('el flujo simple también conserva aproximación y no modifica horas exactas', () => {
    const text = 'Pagar internet hoy alrededor de las 18:00';
    expect(inferredTiming(text, timezone, interpretTask(text, timezone, now))).toMatchObject({ dueTime: '18:00', dueTimeApproximate: true });
    expect(parse('Llamar a Ana mañana a las 19').candidates[0].timing?.plannedTimeApproximate).not.toBe(true);
    expect(formatTaskTime(parse('Llamar a Ana mañana a las 19').candidates[0].timing, 'plannedTime')).toBe('19:00');
  });
  it('mediodía no se cuenta como dos horas diferentes', () => expect(parse('Llamar a Ana hoy a las doce del mediodía').candidates[0].timing?.plannedTime).toBe('12:00'));
});
