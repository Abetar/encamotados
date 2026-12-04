import { describe, expect, it } from 'vitest';
import { interpretTask } from '../src/lib/interpretation';
const now = new Date('2026-12-04T18:00:00Z');
const parse = (text: string) => interpretTask(text, 'America/Mexico_City', now);
describe('horarios cotidianos sin inventar día ni periodo', () => {
  it.each([
    ['Pagar internet antes de las seis', null, 'before', true],
    ['Cobrarle a fulanito el viernes a las ocho', null, 'at', true],
    ['Pagar internet antes de las seis de la tarde', '18:00', 'before', false],
    ['Pagar internet antes de las 18:00', '18:00', 'before', false],
    ['Cobrar el viernes a las ocho de la noche', '20:00', 'at', false],
    ['Cobrar el viernes a las ocho y media de la noche', '20:30', 'at', false],
    ['Cobrar el viernes a las 8 pm', '20:00', 'at', false],
    ['Cobrar mañana a las 08:00', '08:00', 'at', false],
    ['Cobrar mañana a las 8:00', null, 'at', true],
    ['Llamar mañana a la una y cuarto de la tarde', '13:15', 'at', false],
    ['Ir mañana a medianoche', '00:00', 'at', false],
  ])('%s', (title, time, relation, ambiguous) => expect(parse(title).signals).toMatchObject({ time, timeRelation: relation, timeAmbiguous: ambiguous }));
  it('no asigna hoy al detectar antes de las seis', () => expect(parse('Pagar internet antes de las seis de la tarde').date).toBeNull());
  it('no confunde de la mañana con mañana como día', () => expect(parse('Pagar internet antes de las seis de la mañana').date).toBeNull());
  it('conserva día claro aun cuando la hora sea ambigua', () => expect(parse('Cobrarle a fulanito el siguiente viernes a las ocho').date?.value).toBe('2026-12-11'));
  it.each(['Comprar ocho manzanas', 'Pagar 500 pesos', 'Ir a las 25:99', 'Ir a las 18 pm'])('no reconoce una hora válida para %s', title => expect(parse(title).signals.time).toBeNull());
  it('varias horas no se reducen a una elegida silenciosamente', () => expect(parse('Llamar a las 08:00 o a las 18:00').signals).toMatchObject({ time: null, timeAmbiguous: true }));
});
