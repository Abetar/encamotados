import { swipeAction } from './task-swipe';

type Options = {
  state: () => { status: 'OPEN' | 'DONE'; disabled: boolean };
  canStart: (target: EventTarget | null, x: number) => boolean;
  offset: (value: number) => void; suppressClick: () => void;
  commit: (status: 'OPEN' | 'DONE') => void;
};
// React/root touch listeners may be passive. This element-local listener can
// claim a horizontal touch before the browser converts it into vertical scroll.
export function bindTouchSwipe(element: HTMLElement, options: Options) {
  let drag: { id: number; x: number; y: number; horizontal: boolean } | null = null;
  const reset = () => { drag = null; options.offset(0); };
  const start = (event: TouchEvent) => {
    reset();
    if (event.touches.length !== 1 || options.state().disabled) return;
    const touch = event.touches[0];
    if (options.canStart(event.target, touch.clientX)) drag = { id: touch.identifier, x: touch.clientX, y: touch.clientY, horizontal: false };
  };
  const move = (event: TouchEvent) => {
    if (!drag) return;
    if (event.touches.length !== 1 || options.state().disabled) { reset(); return; }
    const touch = Array.from(event.touches).find(item => item.identifier === drag!.id);
    if (!touch) { reset(); return; }
    const dx = touch.clientX - drag.x, dy = touch.clientY - drag.y;
    if (!drag.horizontal) {
      if (Math.abs(dx) >= 6 && Math.abs(dx) >= Math.abs(dy) * 1.1) drag.horizontal = true;
      else if (Math.abs(dy) >= 12 && Math.abs(dy) > Math.abs(dx) * 1.2) { reset(); return; }
      else return;
    }
    if (!event.cancelable) { reset(); return; }
    event.preventDefault();
    const allowed = options.state().status === 'OPEN' ? dx > 0 : dx < 0;
    options.offset(Math.max(-112, Math.min(112, allowed ? dx : dx * .15)));
  };
  const end = (event: TouchEvent) => {
    const origin = drag; reset();
    if (!origin?.horizontal) return;
    options.suppressClick(); if (event.cancelable) event.preventDefault();
    const touch = Array.from(event.changedTouches).find(item => item.identifier === origin.id);
    if (!touch || options.state().disabled) return;
    // Once horizontal is locked, small vertical drift must not cancel completion.
    const next = swipeAction(touch.clientX - origin.x, 0, options.state().status, element.clientWidth);
    if (next) options.commit(next);
  };
  const cancel = () => { if (drag?.horizontal) options.suppressClick(); reset(); };
  element.addEventListener('touchstart', start, { passive: true });
  element.addEventListener('touchmove', move, { passive: false });
  element.addEventListener('touchend', end, { passive: false });
  element.addEventListener('touchcancel', cancel);
  return () => {
    element.removeEventListener('touchstart', start); element.removeEventListener('touchmove', move);
    element.removeEventListener('touchend', end); element.removeEventListener('touchcancel', cancel); drag = null;
  };
}
