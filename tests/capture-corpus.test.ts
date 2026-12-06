import { describe, expect, it } from 'vitest';
import { runCapture } from '../src/lib/capture-engine';
import { segmentConversation } from '../src/lib/interpretation/segmentation';

const parse = (text: string) => runCapture({ text, source: 'dictation', timezone: 'America/Mexico_City', now: new Date('2026-12-04T18:00:00Z') });

describe('corpus de dictado conversacional de una a cuatro acciones', () => {
  it('separa el caso real con así como también sin heredar hora ni vencimiento', () => {
    const result = parse('el día de hoy a más tardar a las 7 necesito cobrarle a mi proveedor así como también el día de mañana necesito facturarle a glassmore');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates[0]).toMatchObject({ title: 'Cobrarle a mi proveedor (a las 7)', dueOn: '2026-12-04', plannedOn: null });
    expect(result.candidates[0].warnings.join(' ')).toContain('am/pm');
    expect(result.candidates[1]).toMatchObject({ title: 'Facturarle a glassmore', plannedOn: '2026-12-05', dueOn: null, warnings: [] });
    expect(result.candidates[1].timing?.plannedTime).toBeUndefined();
    expect(result.candidates[1].timing?.dueTime).toBeUndefined();
  });
  it.each(['así como también', 'así como', 'además', 'además de eso', 'y además', 'aparte', 'aparte de eso', 'y aparte', 'también', 'de paso', 'por otro lado', 'otra cosa es', 'por último', 'finalmente', 'luego'])('confirma acción después del conector %s', connector => {
    const result = parse(`Mañana me toca recoger el paquete ${connector} para el lunes me urge digitalizar los recibos`);
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates.map(task => task.title)).toEqual(['Recoger el paquete', 'Digitalizar los recibos']);
    expect(result.candidates.map(task => task.plannedOn)).toEqual(['2026-12-05', '2026-12-07']);
  });
  it('interpreta cuatro tareas con días y horas locales separados', () => {
    const result = parse('Tengo cuatro pendientes hoy necesito llamar a Ana a las 16 además mañana me toca recoger el paquete aparte para el lunes debo digitalizar los recibos por último el martes hay que enviar el contrato a las 18');
    expect(result.candidates).toHaveLength(4);
    expect(result.candidates.map(task => task.plannedOn)).toEqual(['2026-12-04', '2026-12-05', '2026-12-07', '2026-12-08']);
    expect(result.candidates.map(task => task.timing?.plannedTime ?? null)).toEqual(['16:00', null, null, '18:00']);
    expect(result.notices).toEqual([]);
  });
  it('enumera tres acciones sin puntuación y con verbos fuera del catálogo', () => {
    const result = parse('Tengo tres pendientes el primero plastificar la credencial mañana el segundo es encuadernar el manual el lunes el tercero sincronizar los archivos el martes');
    expect(result.candidates).toHaveLength(3);
    expect(result.candidates.map(task => task.title)).toEqual(['Plastificar la credencial', 'Encuadernar el manual', 'Sincronizar los archivos']);
    expect(result.candidates.map(task => task.plannedOn)).toEqual(['2026-12-05', '2026-12-07', '2026-12-08']);
  });
  it('un nuevo prefijo temporal cambia el ámbito de la lista que sigue', () => {
    const result = parse('Mañana comprar pan y el lunes recoger el paquete y llevar el coche al taller');
    expect(result.candidates.map(task => task.plannedOn)).toEqual(['2026-12-05', '2026-12-07', '2026-12-07']);
  });
  it('no hereda días mediante conectores independientes ni horas mediante conjunciones', () => {
    const result = parse('Mañana a las 18 comprar pan aparte llamar a Ana');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates[1]).toMatchObject({ dueOn: null, plannedOn: null });
    expect(result.candidates[1].timing?.plannedTime).toBeUndefined();
  });
  it('una fecha vaga o recurrencia propia impide heredar una fecha de la lista', () => {
    const result = parse('Mañana comprar pan y renovar licencia en enero y pagar internet cada mes');
    expect(result.candidates).toHaveLength(3);
    expect(result.candidates[1]).toMatchObject({ dueOn: null, plannedOn: null });
    expect(result.candidates[2]).toMatchObject({ dueOn: null, plannedOn: null });
  });
  it('mantiene condiciones, correcciones y negaciones locales en una conversación', () => {
    const result = parse('Si me depositan, recuérdame pagar la renta mañana aparte enviar el reporte hoy no mejor el lunes y no comprar café');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates[0].timing?.condition).toBe('Si me depositan');
    expect(result.candidates[1]).toMatchObject({ title: 'Enviar el reporte', plannedOn: '2026-12-07' });
    expect(result.candidates[1].timing?.condition).toBeUndefined();
  });
  it('acepta una condición como segunda acción sin heredar el día de la primera', () => {
    const result = parse('Mañana comprar pan y si me depositan, recuérdame digitalizar los recibos');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates[1]).toMatchObject({ title: 'Digitalizar los recibos', plannedOn: null, dueOn: null, timing: { condition: 'si me depositan' } });
    const task = parse('Si el viernes no me han depositado, recuérdame preguntar').candidates[0];
    expect(task.title).toBe('Preguntar');
    expect(task.timing?.condition).toBe('Si el viernes no me han depositado');
  });
  it('descarta una acción negada con fecha antepuesta sin borrar la siguiente', () => {
    const result = parse('Comprar pan y mañana no pagar internet aparte el lunes enviar el contrato');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates[1]).toMatchObject({ title: 'Enviar el contrato', plannedOn: '2026-12-07' });
  });
  it.each([
    'Comprar pan y leche para preparar el desayuno',
    'Revisar el contrato con Ana y con Pedro',
    'Comprar papel además de tinta',
    'Llevar el coche al taller para reparar el motor',
    'Comprar el libro "Comer y amar"',
    'Revisar el reporte (comprar y pagar son ejemplos)',
  ])('no divide objetos, finalidad ni texto citado: %s', text => expect(parse(text).candidates).toHaveLength(1));
  it('no corta nombres con puntos ni una hora con abreviatura', () => {
    const result = parse('Revisar example.com mañana a las 7 p.m. y enviar el reporte el lunes');
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates[0].title).toContain('example.com');
    expect(result.candidates[0].timing?.plannedTime).toBe('19:00');
  });
  it('avisa si el número declarado no coincide y conserva el texto original', () => {
    const text = 'Tengo cuatro pendientes mañana necesito llamar a Ana y pagar internet';
    const result = parse(text);
    expect(result.notices.join(' ')).toContain('Mencionaste 4 pendientes y detectamos 2');
    expect(result.originalText).toBe(text);
    expect(result.requiresReview).toBe(true);
  });
  it('conserva referencias al texto fuente para inspeccionar los cortes', () => {
    const text = 'Comprar pan así como también llamar a Ana mañana';
    const clauses = segmentConversation(text);
    expect(clauses).toHaveLength(2);
    for (const clause of clauses) expect(text.slice(clause.start, clause.end).trim()).toBe(clause.text);
  });
});
