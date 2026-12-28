'use client';

import { useEffect, useRef, useState } from 'react';
import { AlignLeft, Bell, CalendarDays, Clock3, LoaderCircle, Plus, Repeat2, Trash2, X } from 'lucide-react';
import { categories } from '@/lib/categories';
import { interpretTask } from '@/lib/interpretation';
import { capturePayload, type CaptureOverrides } from '@/lib/capture';
import { inferredTiming, type TaskTiming } from '@/lib/timing';
import { PrioritySelect, type Priority } from './priority-select';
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
  const [deadlineOpen, setDeadlineOpen] = useState(Boolean(existing?.dueOn || existing?.timing?.dueTime));
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? 'NORMAL');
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
    else if (!existing) dialogRef.current?.querySelector<HTMLTextAreaElement>('textarea[name="title"]')?.focus();
  }, [mode]);

  const currentDue = existing ? dueOn : creation.dueOn ?? '';
  const currentPlanned = existing ? plannedOn : creation.plannedOn ?? '';
  const hasDeadline = deadlineOpen || Boolean(currentDue || timing?.dueTime);
  function updateDate(field: 'dueOn' | 'plannedOn', value: string) {
    if (existing) { if (field === 'dueOn') setDueOn(value); else setPlannedOn(value); }
    else setOverrides({ ...overrides, dueOn: creation.dueOn, plannedOn: creation.plannedOn, [field]: value || null });
  }
  function removeDeadline() { updateDate('dueOn', ''); changeTiming({ dueTime: null, dueTimeApproximate: false }); setDeadlineOpen(false); }
  return <dialog ref={dialogRef} className="task-dialog simple-task-dialog task-editor" aria-labelledby="task-dialog-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <header className="task-editor-header"><div><span className="task-editor-eyebrow">Un pendiente a la vez</span><h2 id="task-dialog-title">{existing ? 'Tu pendiente' : 'Algo menos en tu cabeza.'}</h2><p>Solo agrega los detalles que te sirvan.</p></div><button type="button" className="icon-button" aria-label="Cerrar" disabled={busy} onClick={onClose}><X size={21}/></button></header>
    <form className="task-editor-form" aria-busy={busy} onSubmit={event => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const fields = existing ? { title, category: selectedCategory, priority, dueOn: dueOn || null, plannedOn: plannedOn || null } : creation;
      const repeatChanged = !existing || JSON.stringify(repeat) !== JSON.stringify(existing.repeat ?? null);
      void onSave({ ...fields, timing, ...(useRelativeReminder ? { reminder: { mode: 'AUTO' } } : {}), ...(repeatChanged ? { repeat } : {}), description: values.get('description'), estimateMinutes: values.get('estimateMinutes') ? Number(values.get('estimateMinutes')) : null });
    }}>
      <div className="task-editor-scroll"><fieldset disabled={busy} className="task-editor-body">
        <section className="editor-essential" aria-label="Lo importante">
          <label className="editor-title-label">¿Qué tienes pendiente?<textarea className="editor-title" name="title" autoFocus={!existing} required maxLength={200} rows={2} value={title} placeholder="Por ejemplo, enviar la cotización" onChange={event => { setTitle(event.target.value); if (!event.target.value) setOverrides({}); }}/></label>
          <div className="editor-organize"><label>Categoría<PillSelect label="Categoría" value={selectedCategory} onChange={category => { if (existing) setChosenCategory(category); else setOverrides({ ...overrides, category }); }} options={options.map(value => ({ value, label: value }))}/></label><label>Prioridad<PrioritySelect value={existing ? priority : creation.priority} onChange={value => { if (existing) setPriority(value); else setOverrides({ ...overrides, priority: value }); }}/></label></div>
          {!existing && !overrides.priority && interpretation.priority && <p className="editor-help">Sugerimos prioridad alta por lo que anotaste. Tú decides.</p>}
        </section>

        <section className="editor-section" aria-labelledby="editor-when"><div className="editor-section-heading"><span><CalendarDays size={19}/></span><div><h3 id="editor-when">¿Cuándo lo quieres hacer?</h3><p>Dale un lugar en tu día, si lo necesitas.</p></div></div>
          <div className="editor-date-row"><label>Día<input type="date" name="plannedOn" value={currentPlanned} onChange={event => updateDate('plannedOn',event.target.value)}/></label><label>Hora <span className="editor-optional">opcional</span><input type="time" aria-label="Hora para hacerlo" value={timing?.plannedTime ?? ''} onChange={event => changeTiming({ plannedTime:event.target.value || null })}/></label></div>
          {timing?.plannedTimeApproximate && timing.plannedTime && <button type="button" className="text-button" onClick={() => changeTiming({ plannedTimeApproximate:false })}>Hora aproximada · usarla como exacta</button>}
          {!hasDeadline ? <button type="button" className="editor-add-button" onClick={() => setDeadlineOpen(true)}><Plus size={16}/>Agregar una fecha límite</button> : <div className="editor-deadline"><div className="editor-deadline-heading"><h4>¿Para cuándo debe estar listo?</h4><button type="button" className="icon-button" aria-label="Quitar fecha y hora límite" onClick={removeDeadline}><X size={17}/></button></div><div className="editor-date-row"><label>Fecha límite<input type="date" name="dueOn" value={currentDue} onChange={event => updateDate('dueOn',event.target.value)}/></label><label>Hora <span className="editor-optional">opcional</span><input type="time" aria-label="Hora límite" value={timing?.dueTime ?? ''} onChange={event => changeTiming({ dueTime:event.target.value || null })}/></label></div>{timing?.dueTime && <label>Necesito terminarlo<PillSelect label="Cuándo vence" value={timing.dueRelation ?? 'AT'} options={[{ value:'AT',label:'A esa hora' },{ value:'BEFORE',label:'Antes de esa hora' }]} onChange={value => changeTiming({ dueRelation:value as 'AT' | 'BEFORE' })}/></label>}{timing?.dueTimeApproximate && timing.dueTime && <button type="button" className="text-button" onClick={() => changeTiming({ dueTimeApproximate:false })}>Límite aproximado · usar la hora exacta</button>}<p className="editor-help">Es el último día para resolverlo. No cambia el día en que quieres hacerlo.</p></div>}
          {(timing?.timeNeedsClarification || !existing && interpretation.signals.timeAmbiguous) && <p className="editor-help">La hora no quedó clara. Elígela arriba para que no haya confusión.</p>}
          {!existing && interpretation.hints.some(hint => hint.startsWith('La referencia de fecha')) && <p className="editor-help">No encontramos un día exacto en el texto. Puedes elegirlo arriba.</p>}
          {(timing?.plannedTime && !currentPlanned || timing?.dueTime && !currentDue) && <p className="editor-help">Agrega también el día para que esa hora tenga una fecha.</p>}
        </section>

        <section className="editor-section" aria-labelledby="editor-reminders"><div className="editor-section-heading"><span><Bell size={19}/></span><div><h3 id="editor-reminders">Un empujoncito a tiempo</h3><p>Elige si quieres un aviso con anticipación.</p></div></div>
          {(existing?.reminderMode === 'MANUAL' || existing?.reminderMode === 'OFF') && <p className="editor-help">Al activar anticipación, el aviso se calculará desde la fecha y hora de este pendiente.</p>}
          {!currentDue && !currentPlanned && !repeat && <p className="editor-help editor-reminder-date-note">Agrega un día arriba para poder programar un aviso.</p>}
          <ReminderLeadControl timing={timing} timezone={timezone} defaultMinutes={repeat ? recurringLeadMinutes : 0} recurring={Boolean(repeat)} onChange={value => { setTimingOverride(value); setUseRelativeReminder((value.reminderLeadMinutes ?? 0) > 0 && (existing?.reminderMode === 'MANUAL' || existing?.reminderMode === 'OFF')); }}/>
          {timing?.reminderRequested && existing?.reminderMode !== 'MANUAL' && existing?.reminderMode !== 'OFF' && <button type="button" className="text-button editor-clear-reminder" onClick={() => changeTiming({ reminderRequested:false,reminderLeadMinutes:0 })}>Usar los avisos de mis Preferencias</button>}
          <p className="editor-help">Para recibir avisos, activa las notificaciones en tu dispositivo.</p>
          <div className="editor-repeat"><div className="editor-inline-heading"><Repeat2 size={16}/><h4>¿Lo haces seguido?</h4></div><RepeatControls inline value={repeat} onChange={setRepeat} today={todayIn(timezone)} expression={timing?.recurrenceText}/></div>
        </section>

        <section className="editor-section" aria-labelledby="editor-notes"><div className="editor-section-heading"><span><AlignLeft size={19}/></span><div><h3 id="editor-notes">Algo que quieras recordar</h3><p>Un dato, una idea o el siguiente paso.</p></div></div><label className="sr-only" htmlFor="editor-description">Notas</label><textarea id="editor-description" name="description" maxLength={5000} rows={3} defaultValue={existing?.description ?? ''} placeholder="Escribe una nota, si hace falta…"/>
          <label className="editor-estimate"><span><Clock3 size={16}/>Tiempo que te puede tomar <small>opcional</small></span><span><input type="number" aria-label="Duración en minutos" min={1} max={1440} name="estimateMinutes" defaultValue={existing?.estimateMinutes ?? ''} placeholder="—"/><span>min</span></span></label>
          {timing?.condition && <label className="editor-condition">Condición que anotaste<textarea rows={2} maxLength={1000} value={timing.condition} onChange={event => changeTiming({ condition:event.target.value || undefined })}/><small>Es una nota para ti; no se comprueba automáticamente.</small></label>}
        </section>
        {error && <p role="alert" className="alert">{error}</p>}
      </fieldset></div>
      <footer className="task-editor-footer">{existing && confirmDelete && <p className="editor-delete-warning" role="alert">Vuelve a tocar la papelera para eliminar este pendiente.</p>}{existing && <button type="button" disabled={busy} className="icon-button editor-delete" aria-label={confirmDelete ? 'Confirmar eliminación definitiva' : 'Eliminar pendiente'} title="Eliminar pendiente" onClick={() => { if (confirmDelete) void onDelete(); else setConfirmDelete(true); }}><Trash2 size={18}/></button>}<div><button type="button" className="text-button" disabled={busy} onClick={onClose}>Cancelar</button><button className="button primary" disabled={busy}>{busy && <LoaderCircle size={18} className="spin"/>}{existing ? 'Guardar cambios' : 'Crear pendiente'}</button></div></footer>
    </form>
  </dialog>;
}
