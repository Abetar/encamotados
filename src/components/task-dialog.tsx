'use client';

import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, Trash2, X } from 'lucide-react';
import { categories } from '@/lib/categories';
import { interpretTask } from '@/lib/interpretation';
import { capturePayload, type CaptureOverrides } from '@/lib/capture';
import { CaptureSuggestions } from './capture-suggestions';
import { inferredTiming, type TaskTiming } from '@/lib/timing';
import { copy } from '@/lib/copy';
import { PillSelect } from './pill-select';
import { ReminderLeadControl } from './reminder-lead-control';
import { RepeatControls } from './repeat-controls';
import type { RepeatSpec } from '@/lib/automation';
import { todayIn } from '@/lib/tasks';
import type { TaskDTO } from '@/lib/tasks';

type Props = {
  recurringLeadMinutes?: number; task: TaskDTO | 'new'; timezone: string; busy: boolean; error: string; mode?: 'details' | 'date' | 'delete';
  onClose: () => void; onSave: (body: unknown) => Promise<void>; onDelete: () => Promise<void>;
};

export function TaskDialog({ task, timezone, busy, error, mode = 'details', recurringLeadMinutes = 0, onClose, onSave, onDelete }: Props) {
  const existing = task === 'new' ? null : task;
  const [useRelativeReminder, setUseRelativeReminder] = useState(false);
  const [repeat, setRepeat] = useState<RepeatSpec | null>(existing?.repeat ?? null);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [chosenCategory, setChosenCategory] = useState(existing?.category ?? '');
  const [confirmDelete, setConfirmDelete] = useState(mode === 'delete');
  const [priority, setPriority] = useState<string>(existing?.priority ?? 'NORMAL');
  const [overrides, setOverrides] = useState<CaptureOverrides>({});
  const [dueOn, setDueOn] = useState(existing?.dueOn ?? '');
  const [plannedOn, setPlannedOn] = useState(existing?.plannedOn ?? '');
  const [timingOverride, setTimingOverride] = useState<TaskTiming | null | undefined>(existing ? existing.timing ?? null : undefined);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const interpretation = interpretTask(existing ? '' : title, timezone);
  const creation = capturePayload(title, interpretation, overrides);
  const timing = timingOverride !== undefined ? timingOverride : inferredTiming(title, timezone, interpretation, creation);
  function changeTiming(patch: Partial<TaskTiming>) { setTimingOverride({ timezone, reminderRequested: false, ...timing, ...patch }); }
  const selectedCategory = existing ? chosenCategory : creation.category;
  const options = [...new Set<string>([...categories, ...(existing ? [existing.category] : [])])];

  useEffect(() => {
    dialogRef.current?.showModal();
    if (mode === 'date') dialogRef.current?.querySelector<HTMLInputElement>('input[name="plannedOn"]')?.focus();
  }, [mode]);

  return <dialog ref={dialogRef} className="task-dialog simple-task-dialog" aria-labelledby="task-dialog-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dialog-heading"><h2 id="task-dialog-title">{existing ? 'Tu pendiente' : '¿Qué quieres anotar?'}</h2><button className="icon-button" aria-label="Cerrar" disabled={busy} onClick={onClose}><X size={21} /></button></div>
    <form onSubmit={event => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const fields = existing ? { title, category: selectedCategory, priority, dueOn: dueOn || null, plannedOn: plannedOn || null } : creation;
      const repeatChanged = !existing || JSON.stringify(repeat) !== JSON.stringify(existing.repeat ?? null);
      void onSave({ ...fields, timing, ...(useRelativeReminder ? { reminder: { mode: 'AUTO' } } : {}), ...(repeatChanged ? { repeat } : {}), description: values.get('description'), estimateMinutes: values.get('estimateMinutes') ? Number(values.get('estimateMinutes')) : null });
    }}>
      <label>Pendiente<input name="title" autoFocus required maxLength={200} value={title} onChange={event => { setTitle(event.target.value); if (!event.target.value) setOverrides({}); }} /></label>
      {existing ? <label>Categoría <PillSelect name="category" label="Categoría" value={selectedCategory} onChange={setChosenCategory} options={options.map(value => ({ value, label: value }))} /></label>
        : title.trim() && <CaptureSuggestions interpretation={interpretation} overrides={overrides} onChange={setOverrides} />}
      {existing?.reminderMode === 'MANUAL' && <p className="muted">Al activar anticipación se usará la hora del pendiente en lugar del aviso manual.</p>}
      <ReminderLeadControl timing={timing} timezone={timezone} defaultMinutes={repeat ? recurringLeadMinutes : 0} recurring={Boolean(repeat)} onChange={value => { setTimingOverride(value); if ((value.reminderLeadMinutes ?? 0) > 0 && (existing?.reminderMode === 'MANUAL' || existing?.reminderMode === 'OFF')) setUseRelativeReminder(true); }}/>
      <RepeatControls value={repeat} onChange={setRepeat} today={todayIn(timezone)} expression={timing?.recurrenceText}/>
      <details className="task-extra-details" open={mode === 'date' || Boolean(existing?.dueOn || existing?.plannedOn)}><summary>Fechas (opcional)</summary>
        <div className="form-grid"><label>Fecha límite<input type="date" name="dueOn" value={existing ? dueOn : creation.dueOn ?? ''} onChange={event => {
          if (existing) setDueOn(event.target.value); else setOverrides({ ...overrides, dueOn: event.target.value || null, plannedOn: creation.plannedOn });
        }} /></label><label>Lo quiero hacer el<input type="date" name="plannedOn" value={existing ? plannedOn : creation.plannedOn ?? ''} onChange={event => {
          if (existing) setPlannedOn(event.target.value); else setOverrides({ ...overrides, plannedOn: event.target.value || null, dueOn: creation.dueOn });
        }} /></label></div>
        <p className="muted">Planeada: cuándo quieres hacerlo. Límite: cuándo vence. Cambiar una no modifica la otra.</p>
      </details>
      <details className="task-extra-details" open={Boolean(timing?.dueTime || timing?.plannedTime || timing?.condition || timing?.recurrenceText)}><summary>Horarios y contexto (opcional)</summary>
        <div className="form-grid"><label>Hora límite<input type="time" value={timing?.dueTime ?? ''} onChange={event => changeTiming({ dueTime: event.target.value || null })}/></label><label>Hora planeada<input type="time" value={timing?.plannedTime ?? ''} onChange={event => changeTiming({ plannedTime: event.target.value || null })}/></label></div>
        {timing?.dueTime && timing.dueTimeApproximate && <button type="button" className="text-button" onClick={() => changeTiming({ dueTimeApproximate: false })}>Hora límite aproximada · Fijar como exacta</button>}
        {timing?.plannedTime && timing.plannedTimeApproximate && <button type="button" className="text-button" onClick={() => changeTiming({ plannedTimeApproximate: false })}>Hora planeada aproximada · Fijar como exacta</button>}
        {timing?.dueTime && <label>Límite horario<PillSelect label="Límite horario" value={timing.dueRelation ?? 'AT'} options={[{ value: 'AT', label: 'A las' }, { value: 'BEFORE', label: 'Antes de las' }]} onChange={value => changeTiming({ dueRelation: value as 'AT' | 'BEFORE' })}/></label>}
        {timing?.condition && <label>Condición (no se comprueba automáticamente)<textarea rows={2} maxLength={1000} value={timing.condition} onChange={event => changeTiming({ condition: event.target.value || undefined })}/></label>}
        {timing?.recurrenceText && <label>Texto de repetición (referencia)<input maxLength={200} value={timing.recurrenceText} onChange={event => changeTiming({ recurrenceText: event.target.value || undefined })}/></label>}
        <p className="muted">Los avisos dependen de tus preferencias, del permiso del dispositivo y del servicio de entrega configurado.</p>
        {timing?.reminderRequested && <button type="button" className="text-button" onClick={() => changeTiming({ reminderRequested: false })}>Quitar solicitud de aviso propio</button>}
      </details>
      <details className="task-extra-details" open={Boolean(existing?.description || existing?.estimateMinutes || existing?.priority === 'HIGH')}><summary>Notas y otros detalles</summary>
        <label>Notas<textarea name="description" maxLength={5000} rows={3} defaultValue={existing?.description} /></label>
        <div className="form-grid"><label>Prioridad<PillSelect name="priority" label="Prioridad" value={existing ? priority : creation.priority} onChange={value => {
          if (existing) setPriority(value); else setOverrides({ ...overrides, priority: value as CaptureOverrides['priority'] });
        }} options={Object.entries(copy.priority).map(([value, label]) => ({ value, label }))} /></label><label>Duración (minutos)<input type="number" min={1} max={1440} name="estimateMinutes" defaultValue={existing?.estimateMinutes ?? ''} placeholder="Sin estimar" /></label></div>
      </details>
      {error && <p role="alert" className="alert">{error}</p>}
      <div className="dialog-actions">{existing && <button type="button" disabled={busy} className="text-button danger" onClick={() => { if (confirmDelete) void onDelete(); else setConfirmDelete(true); }}><Trash2 size={17} />{confirmDelete ? '¿Eliminar definitivamente?' : 'Eliminar'}</button>}<button className="button primary" disabled={busy}>{busy && <LoaderCircle size={18} className="spin" />}Guardar</button></div>
    </form>
  </dialog>;
}
