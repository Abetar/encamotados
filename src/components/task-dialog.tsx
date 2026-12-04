'use client';

import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, Trash2, X } from 'lucide-react';
import { categories, recommendCategory } from '@/lib/categories';
import { copy } from '@/lib/copy';
import { PillSelect } from './pill-select';
import type { TaskDTO } from '@/lib/tasks';

type Props = {
  task: TaskDTO | 'new'; busy: boolean; error: string;
  onClose: () => void; onSave: (body: unknown) => Promise<void>; onDelete: () => Promise<void>;
};

export function TaskDialog({ task, busy, error, onClose, onSave, onDelete }: Props) {
  const existing = task === 'new' ? null : task;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [chosenCategory, setChosenCategory] = useState(existing?.category ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [priority, setPriority] = useState<string>(existing?.priority ?? 'NORMAL');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const selectedCategory = chosenCategory || recommendCategory(title);
  const options = [...new Set<string>([...categories, ...(existing ? [existing.category] : [])])];

  useEffect(() => { dialogRef.current?.showModal(); }, []);

  return <dialog ref={dialogRef} className="task-dialog simple-task-dialog" aria-labelledby="task-dialog-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dialog-heading"><h2 id="task-dialog-title">{existing ? 'Tu pendiente' : '¿Qué quieres anotar?'}</h2><button className="icon-button" aria-label="Cerrar" disabled={busy} onClick={onClose}><X size={21} /></button></div>
    <form onSubmit={event => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      void onSave({ title, category: selectedCategory, description: values.get('description'), priority: values.get('priority'), dueOn: values.get('dueOn') || null, plannedOn: values.get('plannedOn') || null, estimateMinutes: values.get('estimateMinutes') ? Number(values.get('estimateMinutes')) : null });
    }}>
      <label>Pendiente<input name="title" autoFocus required maxLength={200} value={title} onChange={event => setTitle(event.target.value)} /></label>
      <label>Categoría <PillSelect name="category" label="Categoría" value={selectedCategory} onChange={setChosenCategory} options={options.map(value => ({ value, label: value }))} /></label>
      {!existing && !chosenCategory && <p className="category-hint">Sugerida por el texto. Puedes elegir otra.</p>}
      <div className="form-grid"><label>Fecha límite<input type="date" name="dueOn" defaultValue={existing?.dueOn ?? ''} /></label><label>Lo quiero hacer el<input type="date" name="plannedOn" defaultValue={existing?.plannedOn ?? ''} /></label></div>
      <details className="task-extra-details" open={Boolean(existing?.description || existing?.estimateMinutes || existing?.priority === 'HIGH')}><summary>Notas y otros detalles</summary>
        <label>Notas<textarea name="description" maxLength={5000} rows={3} defaultValue={existing?.description} /></label>
        <div className="form-grid"><label>Prioridad<PillSelect name="priority" label="Prioridad" value={priority} onChange={setPriority} options={Object.entries(copy.priority).map(([value, label]) => ({ value, label }))} /></label><label>Duración (minutos)<input type="number" min={1} max={1440} name="estimateMinutes" defaultValue={existing?.estimateMinutes ?? ''} placeholder="Sin estimar" /></label></div>
      </details>
      {error && <p role="alert" className="alert">{error}</p>}
      <div className="dialog-actions">{existing && <button type="button" disabled={busy} className="text-button danger" onClick={() => { if (confirmDelete) void onDelete(); else setConfirmDelete(true); }}><Trash2 size={17} />{confirmDelete ? '¿Eliminar definitivamente?' : 'Eliminar'}</button>}<button className="button primary" disabled={busy}>{busy && <LoaderCircle size={18} className="spin" />}Guardar</button></div>
    </form>
  </dialog>;
}

