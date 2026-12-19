'use client';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type PointerEvent } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { bindTouchSwipe } from '@/lib/touch-swipe';
import { swipeAction } from '@/lib/task-swipe';
export function SwipeTask({ id, status, disabled, className, style, children, onChange }: { id: string; status: 'OPEN' | 'DONE'; disabled: boolean; className: string; style: CSSProperties; children: ReactNode; onChange: (status: 'OPEN' | 'DONE') => void }) {
  const start = useRef<{ x: number; y: number; pointer: number; locked: boolean } | null>(null), suppress = useRef(0);
  const [offset, setOffset] = useState(0);
  const row = useRef<HTMLLIElement>(null), current = useRef({ status, disabled, onChange });
  current.current = { status, disabled, onChange };
  const canStart = (target: EventTarget | null, x: number) => {
    const control = (target as HTMLElement)?.closest?.('button,a,input,textarea,select,summary');
    return x >= 24 && x <= window.innerWidth - 24 && (!control || control.classList.contains('bubble-content') || control.classList.contains('bubble-check'));
  };
  useEffect(() => {
    if (!row.current) return;
    return bindTouchSwipe(row.current, { state: () => current.current, canStart, offset: setOffset,
      suppressClick: () => { suppress.current = Date.now() + 400; }, commit: next => current.current.onChange(next) });
  }, []);
  function finish(event: PointerEvent<HTMLLIElement>, cancelled = false) {
    if (event.pointerType === 'touch') return;
    const origin = start.current; start.current = null; setOffset(0);
    if (!origin) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (origin.locked) { suppress.current = Date.now() + 400; event.preventDefault(); }
    const next = cancelled || disabled || !origin.locked ? null : swipeAction(event.clientX - origin.x, 0, status, event.currentTarget.clientWidth);
    if (next) onChange(next);
  }
  return <li ref={row} data-task-id={id} className={`swipe-task ${offset ? 'is-swiping' : ''}`} onPointerDown={event => {
    if (event.pointerType === 'touch' || disabled || !event.isPrimary || event.button !== 0 || !canStart(event.target, event.clientX)) return;
    start.current = { x: event.clientX, y: event.clientY, pointer: event.pointerId, locked: false };
  }} onPointerMove={event => {
    if (event.pointerType === 'touch') return;
    const origin = start.current; if (!origin || origin.pointer !== event.pointerId) return;
    const dx = event.clientX - origin.x, dy = event.clientY - origin.y;
    if (!origin.locked) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { start.current = null; return; }
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      origin.locked = true; event.currentTarget.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    const allowed = status === 'OPEN' ? dx > 0 : dx < 0;
    setOffset(Math.max(-112, Math.min(112, allowed ? dx : dx * .15)));
  }} onPointerUp={event => finish(event)} onPointerCancel={event => finish(event, true)} onLostPointerCapture={event => { if (event.pointerType !== 'touch') { start.current = null; setOffset(0); } }} onClickCapture={event => { if (Date.now() < suppress.current) { event.preventDefault(); event.stopPropagation(); } }}>
    <div className={`swipe-task-hint ${status === 'DONE' ? 'swipe-reopen' : ''}`} aria-hidden="true">{status === 'OPEN' ? <><Check size={20}/>Completar</> : <>Reabrir<RotateCcw size={20}/></>}</div>
    <div className={className} style={{ ...style, transform: `translateX(${offset}px)` }}>{children}</div>
  </li>;
}
