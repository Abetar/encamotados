'use client';

import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, Pencil, X } from 'lucide-react';
import { categories } from '@/lib/categories';
import type { ConversationResult, TaskCandidate } from '@/lib/interpretation/conversation';
import { PrioritySelect } from './priority-select';
import { PillSelect } from './pill-select';
import { ReminderLeadControl } from './reminder-lead-control';
import { RepeatControls } from './repeat-controls';
import { formatTaskTime } from '@/lib/timing';

export function CaptureReview({ result, timezone, busy, error, onClose, onSave, automaticReminders = false, recurringLeadMinutes = 0, deliveryReady = false }: {
  automaticReminders?: boolean; recurringLeadMinutes?: number; deliveryReady?: boolean; result: ConversationResult; timezone: string; busy: boolean; error: string;
  onClose: () => void; onSave: (tasks: TaskCandidate[]) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tasks, setTasks] = useState(result.candidates);
  const [editing, setEditing] = useState<string | null>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  function update(key: string, patch: Partial<TaskCandidate>) {
    setTasks(values => values.map(task => task.key === key ? { ...task, ...patch } : task));
  }
  function updateTime(task: TaskCandidate, field: 'dueTime' | 'plannedTime', value: string) {
    update(task.key, {
      title: value ? task.title.replace(/\s+\((?:antes de las?|a las?|alrededor de las?|cerca de las?|aproximadamente(?: a)? las?|aprox\.?(?: a)? las?|como a las?|m[aá]s o menos a las?) .+\)$/, '') : task.title,
      timing: { timezone, reminderRequested: false, ...task.timing, timeSuggested: false, [field]: value || null, ...(value ? { timeNeedsClarification: false } : {}) },
    });
  }
  return <dialog ref={dialog} className="task-dialog simple-task-dialog capture-review" aria-labelledby="capture-review-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <div className="dialog-heading"><h2 id="capture-review-title">{tasks.length ? `Encontramos ${tasks.length} ${tasks.length === 1 ? 'pendiente' : 'pendientes'}` : 'Vamos a revisar el texto'}</h2><button type="button" disabled={busy} className="icon-button" aria-label="Cerrar revisión" onClick={onClose}><X size={20}/></button></div>
    <p className="muted">Revisa lo importante. Puedes corregir o descartar lo que quieras.</p>
    {result.notices.map(notice => <p className="interpretation-hint" key={notice}>{notice}</p>)}
    <form onSubmit={event => { event.preventDefault(); if (tasks.length) void onSave(tasks); }}>
      <fieldset disabled={busy} className="review-fieldset">
      <ul className="review-candidates">{tasks.map(task => <li key={task.key} className="review-candidate">
        <div className="review-candidate-heading"><strong>{task.title || 'Nuevo pendiente'}</strong><button type="button" className="icon-button" aria-label={`Editar ${task.title || 'nuevo pendiente'}`} onClick={() => setEditing(editing === task.key ? null : task.key)}><Pencil size={17}/></button><button type="button" className="icon-button" aria-label={`Descartar ${task.title || 'nuevo pendiente'}`} onClick={() => setTasks(values => values.filter(item => item.key !== task.key))}><X size={17}/></button></div>
        <div className="review-pills"><PrioritySelect value={task.priority} disabled={busy} onChange={priority => update(task.key, { priority })}/><span>{task.category}</span>{task.dueOn && <span>Límite: {task.dueOn}{task.timing?.dueTime && ` · ${task.timing.dueRelation === 'BEFORE' ? 'antes de ' : ''}${formatTaskTime(task.timing, 'dueTime')}`}</span>}{task.plannedOn && <span>Planeado: {task.plannedOn}{task.timing?.plannedTime && ` · ${formatTaskTime(task.timing, 'plannedTime')}`}</span>}{!task.dueOn && !task.plannedOn && (task.timing?.dueTime || task.timing?.plannedTime) && <span>Hora: {formatTaskTime(task.timing, task.timing.dueTime ? 'dueTime' : 'plannedTime')} · sin día</span>}</div>
        {(task.dueOn || task.plannedOn) && <p className="interpretation-hint">{automaticReminders || task.timing?.reminderRequested ? deliveryReady ? 'Aviso solicitado: al guardar verás su horario o qué falta para programarlo.' : 'Aviso solicitado; falta configurar el envío del servidor. La fecha se guardará.' : 'Esta fecha organiza tu pendiente; todavía no hay un aviso activado.'}</p>}
        {!automaticReminders && <label className="check-option"><input type="checkbox" checked={Boolean(task.timing?.reminderRequested)} onChange={event => update(task.key, { timing: { timezone, ...task.timing, reminderRequested: event.target.checked } })}/>Avisarme de este pendiente</label>}
        {task.timing?.condition && <p className="review-condition">{task.timing.condition}</p>}
        {task.warnings.filter(warning => (!warning.startsWith('Hora sin') || !(task.timing?.dueTime || task.timing?.plannedTime)) && (!warning.startsWith('Repetición') || !task.repeat)).map(warning => <p className="interpretation-hint" key={warning}>{warning.startsWith('Repetición') ? 'Repetición detectada. Puedes activarla en «Se repite».' : warning}</p>)}
        <ReminderLeadControl timing={task.timing} timezone={timezone} defaultMinutes={task.repeat ? recurringLeadMinutes : 0} recurring={Boolean(task.repeat)} onChange={timing => update(task.key, { timing })}/>
        <RepeatControls value={task.repeat ?? null} onChange={repeat => update(task.key, { repeat })} today={new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date())} expression={task.timing?.recurrenceText}/>
        {editing === task.key && <div className="review-edit-fields">
          <label>Pendiente<input autoFocus required maxLength={200} value={task.title} onChange={event => update(task.key, { title: event.target.value })}/></label>
          <label>Categoría<PillSelect label={`Categoría de ${task.title}`} value={task.category} onChange={category => update(task.key, { category })} options={categories.map(value => ({ value, label: value }))}/></label>
          <div className="form-grid"><label>Fecha límite<input type="date" value={task.dueOn ?? ''} onChange={event => update(task.key, { dueOn: event.target.value || null })}/></label><label>Fecha planeada<input type="date" value={task.plannedOn ?? ''} onChange={event => update(task.key, { plannedOn: event.target.value || null })}/></label>
          <label>Hora límite<input type="time" value={task.timing?.dueTime ?? ''} onChange={event => updateTime(task, 'dueTime', event.target.value)}/></label><label>Hora planeada<input type="time" value={task.timing?.plannedTime ?? ''} onChange={event => updateTime(task, 'plannedTime', event.target.value)}/></label></div>
          {task.timing?.dueTime && task.timing.dueTimeApproximate && <button type="button" className="text-button" onClick={() => update(task.key, { timing: { ...task.timing!, dueTimeApproximate: false } })}>Fijar hora límite como exacta</button>}
          {task.timing?.plannedTime && task.timing.plannedTimeApproximate && <button type="button" className="text-button" onClick={() => update(task.key, { timing: { ...task.timing!, plannedTimeApproximate: false } })}>Fijar hora planeada como exacta</button>}
          <label>Notas opcionales<textarea rows={2} maxLength={5000} value={task.description} onChange={event => update(task.key, { description: event.target.value })}/></label>
          {task.timing?.condition && <button type="button" className="text-button" onClick={() => update(task.key, { timing: { ...task.timing!, condition: undefined } })}>No conservar la condición</button>}
          {task.timing?.recurrenceText && <button type="button" className="text-button" onClick={() => update(task.key, { timing: { ...task.timing!, recurrenceText: undefined } })}>No conservar la expresión de repetición</button>}
        </div>}
      </li>)}</ul>
      <details className="review-original"><summary>Ver texto original</summary><p>{result.originalText}</p></details>
      {error && <p role="alert" className="alert">{error}</p>}
      {tasks.length > 20 && <p role="alert">Puedes guardar hasta 20 pendientes por captura. Descarta algunos o divide el texto.</p>}
      <button type="button" className="text-button" disabled={tasks.length >= 20} onClick={() => {
        const key = crypto.randomUUID();
        setTasks(values => [...values, { key, title: '', category: 'Otros', priority: 'NORMAL', dueOn: null, plannedOn: null, timing: null, description: '', warnings: [] }]);
        setEditing(key);
      }}>Agregar otro pendiente</button>
      <div className="dialog-actions"><button type="button" className="text-button" onClick={onClose}>Volver al texto</button><button className="button primary" disabled={!tasks.length || tasks.length > 20 || tasks.some(task => !task.title.trim())}>{busy && <LoaderCircle size={18} className="spin"/>}Guardar {tasks.length === 1 ? 'pendiente' : 'todos'}</button></div>
      </fieldset>
    </form>
  </dialog>;
}
