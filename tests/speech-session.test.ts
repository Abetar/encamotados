import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { bindSpeechLifecycle, createSpeechSession } from '../src/lib/speech-session';
import { captureViewport } from '../src/lib/capture-viewport';
import type { Recognition, SpeechEvent } from '../src/lib/speech';
class FakeRecognition implements Recognition {
  static instances: FakeRecognition[] = [];
  lang = ''; continuous = false; interimResults = false;
  onstart: Recognition['onstart'] = null; onend: Recognition['onend'] = null;
  onerror: Recognition['onerror'] = null; onresult: Recognition['onresult'] = null;
  start = vi.fn(() => this.onstart?.()); stop = vi.fn(); abort = vi.fn();
  constructor() { FakeRecognition.instances.push(this); }
}
const result = (text: string): SpeechEvent => ({ resultIndex: 0, results: { length: 1, 0: { isFinal: true, 0: { transcript: text } } } });
function setup(baseText = '') {
  const callbacks = { baseText, continuous: false, onActive: vi.fn(), onText: vi.fn(), onEnd: vi.fn(), onError: vi.fn() };
  const session = createSpeechSession(FakeRecognition, callbacks); session.start();
  return { session, callbacks, engine: FakeRecognition.instances.at(-1)! };
}
beforeEach(() => { vi.useFakeTimers(); FakeRecognition.instances = []; });
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
it('dos dictados consecutivos no comparten resultados ni eventos tardíos', () => {
  const first = setup(); const staleResult = first.engine.onresult!, staleEnd = first.engine.onend!;
  first.engine.onresult!(result('Pagar internet')); first.engine.onend!();
  const second = setup(); second.engine.onresult!(result('Comprar café'));
  staleResult(result('texto viejo')); staleEnd(); second.engine.onend!();
  expect(first.callbacks.onEnd).toHaveBeenCalledExactlyOnceWith('Pagar internet', true);
  expect(second.callbacks.onEnd).toHaveBeenCalledExactlyOnceWith('Comprar café', true);
  expect(second.engine.onresult).toBeNull(); expect(vi.getTimerCount()).toBe(0);
});
it('actualiza texto en vivo sin duplicar la base al recibir reemplazos', () => {
  const x = setup('También'); x.engine.onresult!(result('pagar')); x.engine.onresult!(result('pagar mañana'));
  expect(x.callbacks.onText).toHaveBeenLastCalledWith('También pagar mañana'); x.session.dispose();
});
it('stop sin evento end libera micrófono y permite otra sesión', () => {
  const x = setup(); x.engine.onresult!(result('Comprar pan')); x.session.stop(); vi.advanceTimersByTime(1200);
  expect(x.callbacks.onActive).toHaveBeenLastCalledWith(false); expect(x.callbacks.onEnd).toHaveBeenCalledExactlyOnceWith('Comprar pan', true);
  const next = setup(); expect(next.engine.start).toHaveBeenCalledOnce(); next.session.dispose();
});
it('error sin end espera el cierre antes de permitir otra sesión y conserva texto', () => {
  const x = setup(); x.engine.onresult!(result('Hacer despensa')); x.engine.onerror!({ error: 'network' });
  expect(x.callbacks.onActive).toHaveBeenLastCalledWith(true); vi.advanceTimersByTime(1200);
  expect(x.callbacks.onActive).toHaveBeenLastCalledWith(false); expect(x.callbacks.onEnd).toHaveBeenCalledWith('Hacer despensa', true); expect(vi.getTimerCount()).toBe(0);
});
it('cancelar conserva texto sin forzar revisión, incluso sin end', () => {
  const x = setup(); x.engine.onresult!(result('Pagar luz')); x.session.stop(true); vi.advanceTimersByTime(1200);
  expect(x.callbacks.onEnd).toHaveBeenCalledExactlyOnceWith('Pagar luz', false);
});
it('no queda escuchando indefinidamente sin recibir resultados', () => {
  const x = setup(); vi.advanceTimersByTime(16_200); expect(x.callbacks.onError).toHaveBeenCalledWith('no-transcript'); expect(x.callbacks.onActive).toHaveBeenLastCalledWith(false);
});
it('desmontar descarta callbacks y aborta el servicio', () => {
  const x = setup(); const late = x.engine.onresult!; x.session.dispose(); late(result('tardío'));
  expect(x.callbacks.onText).not.toHaveBeenCalled(); expect(x.engine.abort).toHaveBeenCalled(); expect(vi.getTimerCount()).toBe(0);
});
it('salir y volver a la PWA libera la sesión sin abrir revisión ni reiniciar el micrófono', () => {
  const page = new EventTarget(), surface = new EventTarget();
  const first = setup(); const late = first.engine.onresult!;
  let current = first.session;
  const unbind = bindSpeechLifecycle(() => current.suspend(), page, surface);
  first.engine.onresult!(result('Pagar renta'));
  page.dispatchEvent(new Event('visibilitychange'));
  expect(first.engine.abort).toHaveBeenCalled(); expect(first.callbacks.onActive).toHaveBeenLastCalledWith(false);
  expect(first.callbacks.onEnd).not.toHaveBeenCalled(); expect(vi.getTimerCount()).toBe(0);
  surface.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  const second = setup(); current = second.session; late(result('sesión vieja'));
  second.engine.onresult!(result('Comprar leche')); second.engine.onend!();
  expect(second.callbacks.onEnd).toHaveBeenCalledExactlyOnceWith('Comprar leche', true); unbind();
});
it('pagehide también limpia cuando el navegador omite visibilitychange; listeners se retiran', () => {
  const page = new EventTarget(), surface = new EventTarget(), x = setup();
  const suspend = vi.fn(() => x.session.suspend()); const unbind = bindSpeechLifecycle(suspend, page, surface);
  surface.dispatchEvent(new Event('pagehide')); expect(suspend).toHaveBeenCalledOnce();
  unbind(); surface.dispatchEvent(new Event('pagehide')); expect(suspend).toHaveBeenCalledOnce();
});
it('no anuncia escucha hasta que el navegador confirme el inicio', () => {
  class WaitingRecognition extends FakeRecognition { start = vi.fn(); }
  const onReady = vi.fn(); const callbacks = { baseText: '', continuous: false, onActive: vi.fn(), onReady, onText: vi.fn(), onEnd: vi.fn(), onError: vi.fn() };
  const session = createSpeechSession(WaitingRecognition, callbacks); session.start(); expect(onReady).not.toHaveBeenCalled();
  FakeRecognition.instances.at(-1)!.onstart!(); expect(onReady).toHaveBeenCalledOnce(); session.dispose();
});
it('un fallo al iniciar no deja la interfaz bloqueada ni temporizadores activos', () => {
  class FailingRecognition extends FakeRecognition { start = vi.fn(() => { throw new Error('blocked'); }); }
  const callbacks = { baseText: '', continuous: false, onActive: vi.fn(), onText: vi.fn(), onEnd: vi.fn(), onError: vi.fn() };
  createSpeechSession(FailingRecognition, callbacks).start(); vi.advanceTimersByTime(1200);
  expect(callbacks.onActive.mock.calls).toEqual([[true], [false]]); expect(callbacks.onError).toHaveBeenCalledWith('start-failed'); expect(vi.getTimerCount()).toBe(0);
});
it.each([[844, 360, 0, 484], [360, 360, 0, 0], [844, 360, 50, 434], [844, 844, 0, 0]])('captura sobre teclado: layout%s / visible%s / offset%s', (layout, height, offsetTop, bottom) => {
  expect(captureViewport(layout, { height, offsetTop })).toEqual({ height, bottom });
});

it('fin natural no aborta un reconocedor ya desconectado', () => {
 const x = setup(); x.engine.onresult!(result('Comprar pan')); x.engine.onend!();
 expect(x.engine.abort).not.toHaveBeenCalled(); expect(x.engine.stop).not.toHaveBeenCalled();
 expect(x.callbacks.onEnd).toHaveBeenCalledExactlyOnceWith('Comprar pan', true);
});
it('reutiliza engine terminado con resultados nuevos sin repetir permisos/instancias', () => {
 const release = vi.fn();
 const firstCallbacks = { baseText: '', continuous: false, onActive: vi.fn(), onText: vi.fn(), onEnd: vi.fn(), onError: vi.fn(), onRelease: release };
 const first = createSpeechSession(FakeRecognition, firstCallbacks); first.start();
 const engine = FakeRecognition.instances[0], late = engine.onresult!;
 engine.onresult!(result('Pagar renta')); engine.onend!(); expect(release).toHaveBeenCalledWith(engine, true);
 const secondCallbacks = { ...firstCallbacks, baseText: '', onText: vi.fn(), onEnd: vi.fn() };
 const second = createSpeechSession(FakeRecognition, secondCallbacks, engine); second.start();
 late(result('viejo')); engine.onresult!(result('Comprar café')); engine.onend!();
 expect(secondCallbacks.onEnd).toHaveBeenCalledExactlyOnceWith('Comprar café', true);
 expect(FakeRecognition.instances).toHaveLength(1); expect(engine.start).toHaveBeenCalledTimes(2); expect(engine.abort).not.toHaveBeenCalled();
});
it('stop normal espera end y nunca manda abort después de onend', () => {
 const x = setup(); x.engine.onresult!(result('Facturar')); x.session.stop();
 expect(x.callbacks.onActive).toHaveBeenLastCalledWith(true); x.engine.onend!(); vi.advanceTimersByTime(2000);
 expect(x.engine.abort).not.toHaveBeenCalled(); expect(x.callbacks.onEnd).toHaveBeenCalledOnce();
});
it('una sesión sin texto se invalida y no muestra escucha indefinida', () => {
 const release = vi.fn(); const callbacks = { baseText: '', continuous: false, onActive: vi.fn(), onText: vi.fn(), onEnd: vi.fn(), onError: vi.fn(), onRelease: release };
 const session = createSpeechSession(FakeRecognition, callbacks); session.start(); vi.advanceTimersByTime(9200);
 expect(callbacks.onError).toHaveBeenCalledWith('no-transcript'); expect(callbacks.onActive).toHaveBeenLastCalledWith(false);
 expect(release).toHaveBeenCalledWith(FakeRecognition.instances[0], false); expect(callbacks.onEnd).not.toHaveBeenCalled(); expect(vi.getTimerCount()).toBe(0);
});
it('fallo al iniciar libera engine y permite siguiente pulsación sin reiniciar la app', () => {
 class BrokenStart extends FakeRecognition { start = vi.fn(() => { throw new Error('busy'); }); }
 const callbacks = { baseText: '', continuous: false, onActive: vi.fn(), onText: vi.fn(), onEnd: vi.fn(), onError: vi.fn() };
 const session = createSpeechSession(BrokenStart, callbacks); session.start(); vi.advanceTimersByTime(1200);
 expect(callbacks.onError).toHaveBeenCalledWith('start-failed'); expect(callbacks.onActive).toHaveBeenLastCalledWith(false);
 const next = setup(); next.engine.onresult!(result('Nueva tarea')); next.engine.onend!(); expect(next.callbacks.onEnd).toHaveBeenCalledWith('Nueva tarea', true);
});
