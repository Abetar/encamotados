import { detectReminderLead } from './reminder-lead';
import { recommendCategory } from '../categories';
import { todayIn } from '../tasks';
import { detectDate, hasExplicitDeadline } from './dates';
import { detectTime, type WorkSchedule } from './times';

export type Interpretation = {
  category: string;
  date: { field: 'dueOn' | 'plannedOn'; value: string; label: string } | null;
  priority: 'HIGH' | null;
  hints: string[];
  signals: {
    recurrence: 'monthly' | 'weekly' | 'daily' | 'unspecified' | null;
    recurrenceDay: number | null;
    waiting: boolean; commitment: boolean; followUp: boolean;
    reminderLeadMinutes?: number; contexts: string[]; time: string | null; timeRelation: 'at' | 'before' | null; timeAmbiguous: boolean; timeApproximate?: boolean; timeSuggested?: boolean;
  };
};

export function interpretTask(title: string, timezone: string, now = new Date(), schedule?: WorkSchedule): Interpretation {
  const lead = detectReminderLead(title);
  const text = lead.text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const recurrence = /\bcada (?:dia )?\d{1,2}\b|\bmensual(?:mente)?\b|\bcada mes\b/.test(text) ? 'monthly'
    : /\bsemanal(?:mente)?\b|\bcada (?:lunes|martes|miercoles|jueves|viernes|sabado|domingo|semana)\b|\btodos los (?:lunes|martes|miercoles|jueves|viernes|sabados|domingos)\b/.test(text) ? 'weekly'
    : /\bdiari[oa](?:mente)?\b|\bcada dia\b|\btodos los dias\b/.test(text) ? 'daily'
    : /\bcada\b|\bse repite\b/.test(text) ? 'unspecified' : null;
  const day = text.match(/\bcada (?:dia )?(\d{1,2})\b/);
  const recurringDay = day && +day[1] >= 1 && +day[1] <= 31 ? +day[1] : null;
  const hints: string[] = [];
  if (lead.minutes !== null) hints.push(lead.minutes ? `Aviso ${lead.minutes} minutos antes, solo para este pendiente.` : 'Aviso a la hora del pendiente.');
  const dates = recurrence ? { value: null, uncertain: false, reference: null } : detectDate(text, todayIn(timezone, now));
  if (recurrence) hints.push('Repetición detectada. Se guardará como un pendiente único; la repetición automática aún no está disponible.');
  if (dates.uncertain) hints.push('La referencia de fecha no es exacta. Se conserva en el texto sin programarla.');
  const clock = detectTime(text, schedule);
  if (clock.suggested) hints.push(`${clock.time} · hora sugerida según tu horario laboral (${schedule?.workStart}–${schedule?.workEnd}, ${timezone}). Revísala antes de guardar.`);
  if (clock.ambiguous) hints.push('Horario detectado sin una hora inequívoca: indica am/pm, mañana/tarde/noche o formato de 24 horas. Se conserva el texto sin programar avisos.');
  else if (clock.time && !clock.suggested) hints.push(`${clock.relation === 'before' ? 'Antes de las' : 'Hora'} ${clock.time}${clock.approximate ? ' aproximada' : ''} detectada.`);
  const waiting = /\b(esperar|esperando|en espera|pendiente de respuesta)\b/.test(text);
  const commitment = /\b(prometio|prometi|se comprometio|quedo en|me debe)\b/.test(text);
  const followUp = /\b(preguntarle|dar seguimiento|seguir con|recordarle|consultar con)\b/.test(text);
  const contexts = [
    [/\ben casa\b/, 'Casa'], [/\ben (?:la )?oficina\b/, 'Oficina'],
    [/\ben la calle\b/, 'Calle'], [/\b(?:con|en) (?:la )?computadora\b/, 'Computadora'],
  ] as const;
  const priority = /\burgente\b|\bprioridad alta\b/.test(text) && !/\bno (?:es |tan |muy )?urgente\b|\bsin urgencia\b/.test(text) ? 'HIGH' : null;
  const due = /\b(pagar|pago|renovar)\b/.test(text) || hasExplicitDeadline(text);
  return {
    category: recommendCategory(title),
    date: dates.value ? { field: due ? 'dueOn' : 'plannedOn', value: dates.value, label: dates.reference ?? dates.value } : null,
    priority,
    hints,
    signals: { ...(lead.minutes !== null ? { reminderLeadMinutes: lead.minutes } : {}), recurrence, recurrenceDay: recurringDay, waiting, commitment, followUp, contexts: contexts.filter(([pattern]) => pattern.test(text)).map(([, value]) => value), time: clock.time, timeRelation: clock.relation, timeAmbiguous: clock.ambiguous, timeSuggested: Boolean(clock.suggested), timeApproximate: Boolean(clock.approximate) },
  };
}
