'use client';
import { repeatNames, repeatSuggestion, type RepeatSpec } from '@/lib/automation';
import { PillSelect } from './pill-select';
export function RepeatControls({ value, onChange, today, expression }: { value: RepeatSpec | null; onChange: (value: RepeatSpec | null) => void; today: string; expression?: string }) {
  const suggestion = repeatSuggestion(expression, today);
  return <details className="task-extra-details"><summary>{value ? `Se repite · ${repeatNames[value.frequency]}` : 'Se repite (opcional)'}</summary>
    {!value && suggestion && <button type="button" className="text-button" onClick={() => onChange(suggestion)}>Usar sugerencia: {repeatNames[suggestion.frequency]}</button>}
    <label>Repetición<PillSelect label="Repetición" value={value?.frequency ?? ''} options={[{ value: '', label: 'No repetir' }, ...Object.entries(repeatNames).map(([value, label]) => ({ value, label }))]} onChange={frequency => onChange(frequency ? { ...(value ?? suggestion ?? { startOn: today, interval: 1 }), frequency: frequency as RepeatSpec['frequency'] } : null)}/></label>
    {value && <><div className="form-grid"><label>Fecha de referencia<input type="date" required value={value.startOn} onChange={e => onChange({ ...value, startOn: e.target.value })}/></label><label>Cada cuántas unidades<input type="number" required min={1} max={365} value={value.interval} onChange={e => onChange({ ...value, interval: +e.target.value })}/></label></div><p className="muted">Al completar se crea solo la próxima ocurrencia. Los días 29–31 pasan al último día si el mes es más corto; luego recuperan su día original. Se omiten fechas vencidas.</p></>}
  </details>;
}
