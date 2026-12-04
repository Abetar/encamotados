'use client';

import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, Trash2, X } from 'lucide-react';
import { categories } from '@/lib/categories';
import { interpretTask } from '@/lib/interpretation';
import { capturePayload, type CaptureOverrides } from '@/lib/capture';
import { CaptureSuggestions } from './capture-suggestions';
import { copy } from '@/lib/copy';
import { PillSelect } from './pill-select';
import type { TaskDTO } from '@/lib/tasks';

type Props = {
  task: TaskDTO | 'new'; timezone: string; busy: boolean; error: string; mode?: 'details' | 'date' | 'delete';
  onClose: () => void; onSave: (body: unknown) => Promise<void>; onDelete: () => Promise<void>;
};

export function TaskDialog({ task, timezone, busy, error, mode = 'details', onClose, onSave, onDelete }: Props) {
  const existing = task === 'new' ? null : task;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [chosenCategory, setChosenCategory] = useState(existing?.category ?? '');
  const [confirmDelete, setConfirmDelete] = useState(mode === 'delete');
  const [priority, setPriority] = useState<string>(existing?.priority ?? 'NORMAL');
  const [overrides, setOverrides] = useState<CaptureOverrides>({});
  const [dueOn, setDueOn] = useState(existing?.dueOn ?? '');
  const [plannedOn, setPlannedOn] = useState(existing?.plannedOn ?? '');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const interpretation = interpretTask(existing ? '' : title, timezone);
  const creation = capturePayload(title, interpretation, overrides);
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
      void onSave({ ...fields, description: values.get('description'), estimateMinutes: values.get('estimateMinutes') ? Number(values.get('estimateMinutes')) : null });
    }}>
      <label>Pendiente<input name="title" autoFocus required maxLength={200} value={title} onChange={event => { setTitle(event.target.value); if (!event.target.value) setOverrides({}); }} /></label>
      {existing ? <label>Categoría <PillSelect name="category" label="Categoría" value={selectedCategory} onChange={setChosenCategory} options={options.map(value => ({ value, label: value }))} /></label>
        : title.trim() && <CaptureSuggestions interpretation={interpretation} overrides={overrides} onChange={setOverrides} />}
      <details className="task-extra-details" open={mode === 'date' || Boolean(existing?.dueOn || existing?.plannedOn)}><summary>Fechas (opcional)</summary>
        <div className="form-grid"><label>Fecha límite<input type="date" name="dueOn" value={existing ? dueOn : creation.dueOn ?? ''} onChange={event => {
          if (existing) setDueOn(event.target.value); else setOverrides({ ...overrides, dueOn: event.target.value || null, plannedOn: creation.plannedOn });
        }} /></label><label>Lo quiero hacer el<input type="date" name="plannedOn" value={existing ? plannedOn : creation.plannedOn ?? ''} onChange={event => {
          if (existing) setPlannedOn(event.target.value); else setOverrides({ ...overrides, plannedOn: event.target.value || null, dueOn: creation.dueOn });
        }} /></label></div>
        <p className="muted">Planeada: cuándo quieres hacerlo. Límite: cuándo vence. Cambiar una no modifica la otra.</p>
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

