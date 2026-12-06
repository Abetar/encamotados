'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { categories } from '@/lib/categories';
import type { Interpretation } from '@/lib/interpretation';
import { PillSelect } from './pill-select';
import type { CaptureOverrides } from '@/lib/capture';
type Props = { interpretation: Interpretation; overrides: CaptureOverrides; onChange: (next: CaptureOverrides) => void };

export function CaptureSuggestions({ interpretation, overrides, onChange }: Props) {
  const [editingDate, setEditingDate] = useState(false);
  const detected = interpretation.date;
  const field = overrides.dueOn ? 'dueOn' : overrides.plannedOn ? 'plannedOn' : detected?.field ?? 'plannedOn';
  const hasManualDate = Object.hasOwn(overrides, 'dueOn') || Object.hasOwn(overrides, 'plannedOn');
  const date = hasManualDate ? overrides[field] : detected?.value;
  const high = (overrides.priority ?? interpretation.priority) === 'HIGH';
  const dateLabel = !hasManualDate && detected && date === detected.value ? detected.label : date;
  return <div className="smart-capture-suggestions">
    <div className="suggestion-chips">
      <PillSelect label="Categoría sugerida" value={overrides.category ?? interpretation.category}
        onChange={category => onChange({ ...overrides, category })}
        options={categories.map(value => ({ value, label: value }))} />
      {(overrides.category ?? interpretation.category) !== 'Otros' && <button type="button" className="suggestion-remove" aria-label="Quitar sugerencia de categoría" onClick={() => onChange({ ...overrides, category: 'Otros' })}><X size={14} /></button>}
      {date && <span className="suggestion-pill"><button type="button" title={date} onClick={() => setEditingDate(!editingDate)} aria-expanded={editingDate} aria-label="Corregir fecha sugerida">{field === 'dueOn' ? 'Límite' : 'Planeado'}: {dateLabel}</button><button type="button" aria-label="Quitar fecha sugerida" onClick={() => { onChange({ ...overrides, dueOn: null, plannedOn: null }); setEditingDate(false); }}><X size={14} /></button></span>}
      {high && <span className="suggestion-pill"><button type="button" aria-label="Cambiar prioridad sugerida a normal" onClick={() => onChange({ ...overrides, priority: 'NORMAL' })}>Importante <X size={14} /></button></span>}
    </div>
    {editingDate && date && <div className="suggestion-date-editor">
      <label>{field === 'dueOn' ? 'Fecha límite sugerida' : 'Fecha planeada sugerida'}<input type="date" value={date} onChange={event => onChange({ ...overrides, dueOn: null, plannedOn: null, [field]: event.target.value || null })} /></label>
      <button type="button" className="text-button" onClick={() => {
        const nextField = field === 'dueOn' ? 'plannedOn' : 'dueOn';
        onChange({ ...overrides, [field]: null, [nextField]: date }); setEditingDate(false);
      }}>Usar como {field === 'dueOn' ? 'fecha planeada' : 'fecha límite'}</button>
    </div>}
    {interpretation.hints.length > 0 && <p className="interpretation-hint">{interpretation.hints.map(hint => hint.startsWith('Repetición detectada') ? 'Repetición detectada. Puedes activarla en «Se repite».' : hint).join(' ')}</p>}
  </div>;
}
