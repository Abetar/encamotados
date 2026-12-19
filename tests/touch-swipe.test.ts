import { expect, it, vi } from 'vitest';
import { bindTouchSwipe } from '../src/lib/touch-swipe';
class Surface extends EventTarget { clientWidth = 350; }
const point = (x: number, y: number, identifier = 1) => ({ clientX: x, clientY: y, identifier });
function setup(status: 'OPEN' | 'DONE' = 'OPEN') {
 const element = new Surface(); const state = { status, disabled: false }, commit = vi.fn(), offset = vi.fn(), suppressClick = vi.fn();
 const registration = vi.spyOn(element, 'addEventListener');
 const unbind = bindTouchSwipe(element as unknown as HTMLElement, { state: () => state, canStart: () => true, commit, offset, suppressClick });
 function fire(name: string, x: number, y: number, extras = {}) {
  const event = Object.assign(new Event(name, { cancelable: true }), { touches: name === 'touchend' ? [] : [point(x, y)], changedTouches: [point(x, y)] }, extras);
  element.dispatchEvent(event); return event;
 }
 return { element, state, commit, offset, suppressClick, fire, unbind, registration };
}
it('touchmove no pasivo reclama diagonal leve antes de que el navegador haga scroll', () => {
 const x = setup(); expect(x.registration).toHaveBeenCalledWith('touchmove', expect.any(Function), { passive: false });
 x.fire('touchstart', 50, 200); expect(x.fire('touchmove', 59, 205).defaultPrevented).toBe(true);
 x.fire('touchmove', 150, 255); const ended = x.fire('touchend', 160, 260);
 expect(ended.defaultPrevented).toBe(true); expect(x.commit).toHaveBeenCalledExactlyOnceWith('DONE'); expect(x.suppressClick).toHaveBeenCalledOnce(); x.unbind();
});
it('scroll vertical sigue nativo y nunca completa aunque luego cambie dirección', () => {
 const x = setup(); x.fire('touchstart', 50, 100); expect(x.fire('touchmove', 52, 120).defaultPrevented).toBe(false);
 expect(x.fire('touchmove', 170, 130).defaultPrevented).toBe(false); x.fire('touchend', 170, 130); expect(x.commit).not.toHaveBeenCalled(); x.unbind();
});
it('reabre a izquierda; dirección incorrecta y toques no cambian estado', () => {
 const x = setup('DONE'); x.fire('touchstart', 250, 100); x.fire('touchmove', 240, 104); x.fire('touchend', 130, 130); expect(x.commit).toHaveBeenCalledExactlyOnceWith('OPEN');
 x.commit.mockClear(); x.fire('touchstart', 100, 100); x.fire('touchend', 100, 100); expect(x.commit).not.toHaveBeenCalled(); x.unbind();
});
it('multitouch, cancelación, scroll ya tomado o cambio a busy cancelan sin mutar', () => {
 for (const cause of ['multi', 'cancel', 'scroll', 'busy']) {
  const x = setup(); x.fire('touchstart', 50, 100); x.fire('touchmove', 60, 102);
  if (cause === 'multi') x.fire('touchmove', 170, 102, { touches: [point(170, 102), point(180, 110, 2)] });
  if (cause === 'cancel') x.fire('touchcancel', 170, 102);
  if (cause === 'scroll') { const event = Object.assign(new Event('touchmove', { cancelable: false }), { touches: [point(170, 102)] }); x.element.dispatchEvent(event); }
  if (cause === 'busy') x.state.disabled = true;
  x.fire('touchend', 180, 102); expect(x.commit).not.toHaveBeenCalled(); x.unbind();
 }
});
it('retira listeners al desmontar y no captura gestos posteriores', () => {
 const x = setup(); x.unbind(); x.fire('touchstart', 50, 100); x.fire('touchmove', 170, 100); x.fire('touchend', 170, 100); expect(x.commit).not.toHaveBeenCalled();
});
