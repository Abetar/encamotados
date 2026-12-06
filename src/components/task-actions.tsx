'use client';

import { useEffect, useRef } from 'react';
import { CategoryIcon } from './category-icon';
import type { TaskDTO } from '@/lib/tasks';

export type QuickAction = 'edit' | 'today' | 'tomorrow' | 'date' | 'clear' | 'duplicate' | 'delete' | 'reminder' | 'repeat' | 'followup';
const actions: ReadonlyArray<[QuickAction, string]> = [
  ['edit', 'Editar'], ['reminder', 'Recordatorio'], ['repeat', 'Se repite'], ['followup', 'Dar seguimiento'], ['today', 'Mover a hoy'], ['tomorrow', 'Mover a mañana'],
  ['date', 'Cambiar fecha planeada'], ['clear', 'Quitar fecha planeada'], ['duplicate', 'Duplicar'], ['delete', 'Eliminar'],
];

export function TaskActions({ task, busy, onAction }: { task: TaskDTO; busy: boolean; onAction: (action: QuickAction) => void }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node) && ref.current) ref.current.open = false; };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  return <details ref={ref} className="task-actions" onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); if (ref.current) { ref.current.open = false; ref.current.querySelector('summary')?.focus(); } }
  }}>
    <summary aria-label={`Acciones de ${task.title}`} title={`Acciones · ${task.category}`}><CategoryIcon category={task.category} /><span className="action-indicator" aria-hidden="true">···</span></summary>
    <div className="task-actions-popover" aria-label={`Opciones de ${task.title}`}>
      {actions.map(([key, label]) => <button key={key} type="button" aria-label={label} disabled={busy} className={key === 'delete' ? 'danger' : ''} onClick={() => {
        if (ref.current) { ref.current.open = false; ref.current.querySelector('summary')?.focus(); }
        onAction(key);
      }}>{label}</button>)}
      <small>Mover o quitar cambia solo la fecha planeada. El vencimiento se conserva.</small>
    </div>
  </details>;
}
