'use client';
import { repeatNames, repeatSuggestion, type RepeatSpec } from '@/lib/automation';
import { PillSelect } from './pill-select';
export function RepeatControls({ value, onChange, today, expression, inline = false }: { inline?: boolean; value: RepeatSpec | null; onChange: (value: RepeatSpec | null) => void; today: string; expression?: string }) {
  const suggestion = repeatSuggestion(expression, today);
  const fields = <>
    {!value && suggestion && <button type="button" className="text-button" onClick={() => onChange(suggestion)}>Usar sugerencia: {repeatNames[suggestion.frequency]}</button>}
    <label>{inline ? 'Frecuencia' : 'Repetición'}<PillSelect label="Repetición" value={value?.frequency ?? ''} options={[{ value: '', label: inline ? 'Una sola vez' : 'No repetir' }, ...Object.entries(repeatNames).map(([value, label]) => ({ value, label }))]} onChange={frequency => onChange(frequency ? { ...(value ?? suggestion ?? { startOn: today, interval: 1 }), frequency: frequency as RepeatSpec['frequency'] } : null)}/></label>
    {value && <><div className="form-grid"><label>{inline ? 'Empieza el' : 'Fecha de referencia'}<input type="date" required value={value.startOn} onChange={e => onChange({ ...value, startOn: e.target.value })}/></label><label>{inline ? `Repetir cada (${value.frequency === 'DAILY' ? 'días' : value.frequency === 'WEEKLY' ? 'semanas' : value.frequency === 'MONTHLY' ? 'meses' : 'años'})` : 'Cada cuántas unidades'}<input type="number" required min={1} max={365} value={value.interval} onChange={e => onChange({ ...value, interval: +e.target.value })}/></label></div><p className="muted">{inline ? 'Al resolver este pendiente, crearemos el siguiente. No se acumulan repeticiones vencidas.' : 'Al completar se crea solo la próxima ocurrencia. Los días 29–31 pasan al último día si el mes es más corto; luego recuperan su día original. Se omiten fechas vencidas.'}</p></>}
  </>;
  return inline ? <div className="repeat-inline">{fields}</div> : <details className="task-extra-details"><summary>{value ? `Se repite · ${repeatNames[value.frequency]}` : 'Se repite (opcional)'}</summary>{fields}</details>;
}
