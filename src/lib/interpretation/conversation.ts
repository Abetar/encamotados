import type { RepeatSpec } from '../automation';
import { interpretTask } from './index';
import { detectDate, hasExplicitDeadline } from './dates';
import { todayIn } from '../tasks';
import { taskTimingSchema, type TaskTiming } from '../timing';

import { normalize, stripTemporal, findAction } from './spanish';
import { segmentConversation } from './segmentation';
import { detectTime, defaultWorkSchedule, type WorkSchedule } from './times';

export type TaskCandidate = {
  key: string; title: string; category: string; priority: 'LOW' | 'NORMAL' | 'HIGH';
  dueOn: string | null; plannedOn: string | null; timing: TaskTiming | null;
  description: string; warnings: string[]; repeat?: RepeatSpec | null;
};
export type ConversationResult = { originalText: string; candidates: TaskCandidate[]; notices: string[]; requiresReview: boolean };

export function interpretConversation(originalText: string, timezone: string, now = new Date(), schedule: WorkSchedule = defaultWorkSchedule): ConversationResult {
  const candidates: TaskCandidate[] = [];
  const notices: string[] = [];
  const source = originalText.trim();
  if (!source) return { originalText, candidates, notices, requiresReview: false };
  if (source.length > 6000) return { originalText, candidates, notices: ['Divide el texto en fragmentos de hasta 6,000 caracteres.'], requiresReview: true };
  const parts = segmentConversation(source);
  let sharedDate: string | null = null;
  let sharedPrefix = '';
  let reviewed = false;
  for (let index = 0; index < parts.length; index++) {
    let clause = parts[index].text.trim().replace(/,\s*(?:este|pues|eh|mmm|bueno)\s*,/gi, ' ');
    const isGroupStart = index === 0 || parts[index].group !== parts[index - 1].group;
    if (isGroupStart) { sharedDate = null; sharedPrefix = ''; }
    const groupHasMultiple = parts.filter(part => part.group === parts[index].group).length > 1;
    const normalized = normalize(clause);
    if (/^(?:ya (?:pague|compre|envie|hice|termine|resolvi|cancele)|ya no|no (?:tengo que|voy a|hace falta))\b/.test(normalize(stripTemporal(clause)))) { reviewed = true; continue; }
    let condition: string | undefined;
    const conditional = normalized.startsWith('si ') ? /,?\s*(?:recuerdame|acuerdate de)\s+/i.exec(normalized) : null;
    if (conditional) {
      condition = clause.slice(0, conditional.index).trim().replace(/,$/, '');
      clause = clause.slice(conditional.index + conditional[0].length);
      reviewed = true;
    }
    const correction = /,\s*(?:no\s*,?\s*(?:mejor\s+)?|mejor\s+)|\s+no\s+mejor\s+/i.exec(normalize(clause));
    if (correction) {
      clause = `${stripTemporal(clause.slice(0, correction.index))} ${clause.slice(correction.index + correction[0].length)}`.trim();
      reviewed = true;
    }
    const match = findAction(clause);
    if (!match) {
      if (parts.length > 1) {
        notices.push(`No pude interpretar este fragmento: «${clause}». Revísalo en el texto original para no perder un pendiente.`);
        reviewed = true; continue;
      }
      if (/^(?:ya |no |el |la |hoy (?:es|esta)|si |creo |pienso |me gusta |estoy |tengo (?!que)|hace buen )/.test(normalize(clause))) { reviewed = true; continue; }
      // Explicit short captures such as "Dentista" remain valid without a verb.
      if (clause.length > 200) { notices.push('No pude separar una acción con certeza. Conserva el texto y ajústalo.'); continue; }
    }
    if (/^no\s+/.test(normalize(stripTemporal(clause)))) { reviewed = true; continue; }
    const prefix = match ? clause.slice(0, match.index) : '';
    const own = interpretTask(clause, timezone, now, schedule);
    if (isGroupStart && groupHasMultiple && prefix) {
      sharedDate = detectDate(normalize(prefix), todayIn(timezone, now)).value;
      sharedPrefix = sharedDate ? prefix : '';
    }
    const context = condition ? `${condition} ${clause}` : clause;
    const interpretation = interpretTask(context, timezone, now, schedule);
    const uncertainDate = interpretation.hints.some(hint => hint.startsWith('La referencia de fecha'));
    const date = interpretation.date?.value ?? (uncertainDate || interpretation.signals.recurrence ? null : sharedDate);
    const explicitDeadline = hasExplicitDeadline(normalize(context));
    const conversationalPlanning = Boolean(prefix && detectDate(normalize(prefix), todayIn(timezone, now)).value) || Boolean(sharedPrefix && !own.date) || groupHasMultiple;
    const dateField = explicitDeadline ? 'dueOn' : conversationalPlanning ? 'plannedOn' : interpretation.date?.field ?? 'plannedOn';
    let title = match ? clause.slice(match.index) : clause;
    const recurrence = interpretation.signals.recurrence ? title.match(/\bcada\b.*|\b(?:todos los|diariamente|semanalmente|mensualmente)\b.*/i)?.[0] : undefined;
    if (recurrence) title = title.replace(recurrence, '');
    const clockReference = detectTime(parts[index].text).reference;
    title = (uncertainDate || clockReference === 'varias horas' ? title : stripTemporal(title)).replace(/\b(?:urgente|prioridad alta)\b/gi, '').replace(/\s+/g, ' ').trim();
    if (!title || title.length > 200) { notices.push('Una acción necesita un título más corto para poder guardarse.'); reviewed = true; continue; }
    title = title[0].toLocaleUpperCase('es') + title.slice(1);
    const clock = interpretation.signals;
    const timing = taskTimingSchema.parse({
      ...(clock.timeSuggested ? { timeSuggested: true } : {}),
      ...(clock.reminderLeadMinutes !== undefined ? { reminderLeadMinutes: clock.reminderLeadMinutes } : {}),
      timezone, reminderRequested: clock.reminderLeadMinutes !== undefined || /\b(?:recuerdame|acuerdate|recordatorio|avisame)\b/.test(normalize(parts[index].text)),
      ...(clock.time ? { [dateField === 'dueOn' ? 'dueTime' : 'plannedTime']: clock.time } : {}),
      ...(clock.timeApproximate ? { [dateField === 'dueOn' ? 'dueTimeApproximate' : 'plannedTimeApproximate']: true } : {}),
      ...(explicitDeadline ? { dueRelation: 'BEFORE' } : {}),
      ...(condition ? { condition } : {}), ...(recurrence ? { recurrenceText: recurrence } : {}),
    });
    const warnings: string[] = [];
    if (clock.timeSuggested) { reviewed = true; warnings.push(`${clock.time} · hora sugerida según tu horario laboral (${schedule.workStart}–${schedule.workEnd}, ${timezone}). Puedes cambiarla.`); }
    if (parts[index].inferred) warnings.push('Separé esta acción sin un conector explícito. Confirma que sea otro pendiente.');
    if (uncertainDate) warnings.push('La fecha no es exacta. Conservamos la expresión sin elegir un día.');
    if (clock.timeAmbiguous) warnings.push('Hora sin am/pm: puedes aclararla o conservar la expresión sin programar avisos.');
    if (condition) warnings.push('La condición se conservará; la app no puede comprobar si se cumplió.');
    if (recurrence) warnings.push('Repetición detectada; todavía no se ejecuta automáticamente.');
    if (timing.reminderRequested && (!date || !clock.time)) warnings.push('Para programar el aviso, revisa que tenga un día y una hora claros.');
    if (clock.timeAmbiguous) {
      // Preserve unresolved clock words: they must not vanish when the title is shortened.
      const expression = clockReference === 'varias horas' ? null : clockReference;
      if (expression && !normalize(title).includes(normalize(expression))) title = `${title} (${expression})`;
    }
    if (title.length > 200) { notices.push('Una acción excede el tamaño permitido; revisa el texto original.'); continue; }
    candidates.push({ key: `candidate-${index}`, title, category: interpretation.category, priority: interpretation.priority ?? 'NORMAL', dueOn: dateField === 'dueOn' ? date : null, plannedOn: dateField === 'plannedOn' ? date : null, timing, description: '', warnings });
  }
  const countWords: Record<string, number> = { un: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };
  const declared = normalize(source).match(/\b(?:tengo|son|anota|traigo)\s+(\d+|un|uno|dos|tres|cuatro|cinco|seis)\s+(?:pendientes?|tareas?|cosas?)\b/);
  const expectedCount = declared ? countWords[declared[1]] ?? Number(declared[1]) : null;
  if (expectedCount && expectedCount !== candidates.length) {
    notices.push(`Mencionaste ${expectedCount} pendientes y detectamos ${candidates.length}. Revisa el texto original; puedes agregar los que falten antes de guardar.`);
    reviewed = true;
  }
  if (!candidates.length && !notices.length) notices.push('No detecté una acción pendiente con suficiente claridad. Puedes ajustar el texto.');
  return { originalText, candidates, notices, requiresReview: reviewed || candidates.length !== 1 || parts.length > 1 };
}
