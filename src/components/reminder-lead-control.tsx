'use client';
import type { TaskTiming } from '@/lib/timing';
export function ReminderLeadControl({ timing, timezone, onChange, defaultMinutes = 0, recurring = false }: { defaultMinutes?: number; recurring?: boolean; timing: TaskTiming | null | undefined; timezone: string; onChange: (timing: TaskTiming) => void }) {
  const minutes = timing?.reminderLeadMinutes ?? defaultMinutes;
  const change = (value: number) => onChange({ timezone, reminderRequested: false, ...timing, reminderLeadMinutes: value, ...(value > 0 ? { reminderRequested: true } : {}) });
  return <div className="reminder-lead-control"><label className="check-option"><input type="checkbox" checked={minutes > 0} onChange={event => change(event.target.checked ? 5 : 0)}/>Avisarme antes</label>{minutes > 0 && <label>Minutos antes de este pendiente<input type="number" min={1} max={10080} value={minutes} onChange={event => { const value = Number(event.target.value); if (Number.isInteger(value) && value > 0 && value <= 10080) change(value); }}/></label>}<p className="muted">{minutes > 0 ? `${minutes} minutos antes${recurring ? ' en esta serie' : ', solo este pendiente'}.` : 'Opcional, solo para este pendiente.'}</p></div>;
}
