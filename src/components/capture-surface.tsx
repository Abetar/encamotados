'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Plus, X } from 'lucide-react';
import { captureViewport } from '@/lib/capture-viewport';

// The form stays mounted across breakpoints and closing: one draft, one microphone.
export function CaptureSurface({ children, open, onOpenChange, busy, dictating, otherDialog }: {
  children: ReactNode; open: boolean; onOpenChange: (open: boolean) => void;
  busy: boolean; dictating: boolean; otherDialog: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [mobile, setMobile] = useState<boolean | null>(null);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 600px)');
    const update = () => setMobile(media.matches);
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const element = dialog.current, viewport = window.visualViewport;
    if (!element || !viewport || !mobile || !(open || dictating)) return;
    let frame = 0;
    const update = (event?: Event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bounds = captureViewport(document.documentElement.clientHeight, viewport);
        element.style.setProperty('--capture-bottom', `${bounds.bottom}px`);
        element.style.setProperty('--capture-height', `${bounds.height}px`);
        element.style.setProperty('--capture-safe', bounds.bottom > 80 ? '0px' : 'env(safe-area-inset-bottom)');
        if (event?.type === 'resize' && document.activeElement?.tagName === 'TEXTAREA' && element.contains(document.activeElement)) {
          document.activeElement.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      });
    };
    update(); viewport.addEventListener('resize', update); viewport.addEventListener('scroll', update); window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame); viewport.removeEventListener('resize', update); viewport.removeEventListener('scroll', update); window.removeEventListener('resize', update);
      ['--capture-bottom', '--capture-height', '--capture-safe'].forEach(key => element.style.removeProperty(key));
    };
  }, [mobile, open, dictating]);
  useEffect(() => {
    const element = dialog.current;
    if (!element || mobile === null) return;
    if (mobile) {
      if (open || dictating) {
        if (element.open && !element.matches(':modal')) element.close();
        if (!element.open) {
          element.showModal();
          if (!dictating) element.querySelector('textarea')?.focus({ preventScroll: true });
        }
      } else if (element.open) {
        element.close();
        if (!trigger.current?.hidden) trigger.current?.focus({ preventScroll: true });
      }
    } else {
      if (element.matches(':modal')) element.close();
      if (!element.open) element.show();
    }
  }, [mobile, open, dictating]);
  return <>
    <div className="capture-dock">
      <dialog ref={dialog} id="capture-surface" className="capture-surface" data-capture-open={open || dictating} aria-labelledby="capture-surface-title"
        onCancel={event => { event.preventDefault(); if (mobile && !busy && !dictating) onOpenChange(false); }}>
        <div className="capture-sheet-heading">
          <div><h2 id="capture-surface-title">Fuera de tu cabeza</h2><p>Escríbelo o cuéntalo. Lo anotamos contigo.</p></div>
          <button type="button" className="icon-button" disabled={busy || dictating} aria-label="Cerrar captura y conservar borrador" onClick={() => onOpenChange(false)}><X size={21}/></button>
        </div>
        {children}
      </dialog>
    </div>
    <button ref={trigger} type="button" className="capture-fab" hidden={open || dictating || otherDialog} disabled={busy} aria-label="Anotar un pendiente" aria-haspopup="dialog" aria-expanded={open || dictating} aria-controls="capture-surface" onClick={() => onOpenChange(true)}><Plus size={29}/></button>
  </>;
}
