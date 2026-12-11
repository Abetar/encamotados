'use client';
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { TaskDTO } from '@/lib/tasks';
import { addDays } from '@/lib/interpretation/dates';
import type { RepeatSpec } from '@/lib/automation';
import { RepeatControls } from './repeat-controls';
export function TaskScheduleDialog({ task, mode, today, timezone, busy, error, onSave, onClose }: { task: TaskDTO; mode: 'reminder' | 'repeat' | 'followup'; today: string; timezone: string; busy: boolean; error: string; onSave: (body: unknown) => Promise<void>; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [applyToSeries, setApplyToSeries] = useState(true);
  const [day, setDay] = useState(mode === 'followup' ? task.followUpOn ?? today : today), [time, setTime] = useState('09:00'), [repeat, setRepeat] = useState<RepeatSpec | null>(task.repeat ?? null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const save = (body: Record<string, unknown>) => { if (!busy) void onSave({ ...(mode === 'reminder' && task.repeat ? { reminderScope: applyToSeries ? 'SERIES' : 'ONCE' } : {}), ...body }); };
  return <dialog ref={ref} className="task-dialog simple-task-dialog" aria-labelledby="schedule-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}><div className="dialog-heading"><h2 id="schedule-title">{mode === 'reminder' ? '¿Cuándo te avisamos?' : mode === 'repeat' ? 'Un pendiente que se repite' : 'Dar seguimiento'}</h2><button className="icon-button" disabled={busy} aria-label="Cerrar programación" onClick={onClose}><X size={21}/></button></div><p>{task.title}</p>
    <fieldset disabled={busy} className="review-fieldset">
    {mode === 'repeat' ? <><RepeatControls value={repeat} onChange={setRepeat} today={today} expression={task.timing?.recurrenceText}/><p className="muted">Cambiar la regla no modifica ocurrencias completadas. Quitar repetición conserva el pendiente actual.</p><button className="button primary" onClick={() => save({ repeat })}>Guardar repetición</button></> : <>
      {mode === 'reminder' && task.repeat && <label className="check-option"><input type="checkbox" checked={applyToSeries} onChange={event => setApplyToSeries(event.target.checked)}/>También en las siguientes repeticiones</label>}
      {mode === 'followup' && <><p>La app te recuerda revisar; tú confirmas si llegó la respuesta o se cumplió la condición.</p>{task.timing?.condition && <p>{task.timing.condition}</p>}<div className="dialog-actions"><button className="button secondary" onClick={() => save({ status: 'DONE' })}>Ya se resolvió</button><button className="text-button" onClick={() => save({ followUpOn: addDays(today, 1) })}>Todavía no · mañana</button></div></>}
      <div className="dialog-actions">{[1, 3, 7].map(days => <button key={days} className="button secondary" onClick={() => save(mode === 'followup' ? { followUpOn: addDays(today, days) } : { reminder: { mode: 'LOCAL', day: addDays(today, days), time } })}>{days === 1 ? 'Mañana' : days === 3 ? 'En tres días' : 'En una semana'}</button>)}</div>
      <form onSubmit={event => { event.preventDefault(); save(mode === 'followup' ? { followUpOn: day } : { reminder: { mode: 'LOCAL', day, time } }); }}><div className="form-grid"><label>{mode === 'followup' ? 'Próximo seguimiento' : 'Día del aviso'}<input type="date" required value={day} onChange={e => setDay(e.target.value)}/></label>{mode === 'reminder' && <label>Hora del aviso<input type="time" required value={time} onChange={e => setTime(e.target.value)}/></label>}</div><p className="muted">Zona: {timezone}. Se respeta el silencio de tus preferencias; puede cambiar el momento del aviso.</p><button className="button primary">Guardar {mode === 'followup' ? 'seguimiento' : 'aviso'}</button></form>
      <div className="dialog-actions">{mode === 'reminder' && <><button className="text-button" onClick={() => save({ reminderScope: 'ONCE', reminder: { mode: 'AT', at: new Date(Date.now() + 10 * 60_000).toISOString() } })}>Posponer solo este aviso 10 minutos</button><button className="text-button" onClick={() => save({ reminder: { mode: 'AUTO' } })}>Usar mis preferencias</button></>}
      <button className="text-button" onClick={() => save(mode === 'followup' ? { followUpOn: null } : { reminder: { mode: 'OFF' } })}>{mode === 'followup' ? 'Quitar seguimiento' : 'Quitar aviso'}</button></div>
    </>}{error && <p role="alert" className="alert">{error}</p>}
    </fieldset></dialog>;
}
