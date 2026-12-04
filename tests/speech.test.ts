import { describe, expect, it } from 'vitest';
import { accumulateSpeech, speechText, type SpeechEvent } from '../src/lib/speech';
function event(values: Array<[string, boolean]>, from = 0): SpeechEvent {
  return { resultIndex: from, results: Object.assign(values.map(([transcript, isFinal]) => ({ isFinal, 0: { transcript } })), { length: values.length }) };
}
describe('acumulación de dictado', () => {
  it('reemplaza parciales sin duplicar palabras ni finales repetidos', () => {
    let state = accumulateSpeech(new Map(), event([['Tengo que', false]]));
    state = accumulateSpeech(state, event([['Tengo que pagar internet', true]]));
    state = accumulateSpeech(state, event([['Tengo que pagar internet', true], ['y comprar', false]], 1));
    state = accumulateSpeech(state, event([['Tengo que pagar internet', true], ['y comprar croquetas', true]], 1));
    state = accumulateSpeech(state, event([['Tengo que pagar internet', true], ['y comprar croquetas', true]], 0));
    expect(speechText(state)).toBe('Tengo que pagar internet y comprar croquetas');
  });
  it('conserva parciales para revisión al fallar, pero distingue finales', () => {
    const state = accumulateSpeech(new Map(), event([['Pagar internet', true], ['mañana a las', false]]));
    expect(speechText(state)).toContain('mañana a las');
    expect(speechText(state, true)).toBe('Pagar internet');
  });
  it('elimina parciales retirados por el navegador', () => {
    let state = accumulateSpeech(new Map(), event([['Pagar', true], ['otra', false]]));
    state = accumulateSpeech(state, event([['Pagar', true]], 1));
    expect(speechText(state)).toBe('Pagar');
  });
});
