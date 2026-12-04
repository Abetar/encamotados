import { interpretTask } from './index';
import { detectDate, hasExplicitDeadline } from './dates';
import { todayIn } from '../tasks';
import { taskTimingSchema, type TaskTiming } from '../timing';

const verbs = 'comprar(?:le|les)?|pagar|cobrar(?:le|les)?|enviar|llevar|llamar(?:le)?|revisar|hacer|realizar|facturar|redactar|contactar|actualizar|organizar|tramitar|registrar|programar|renovar|preguntar(?:le)?|recoger|agendar|pedir(?:le)?|preparar|buscar|entregar|devolver|cancelar|solicitar|esperar|confirmar|visitar|hablar|terminar|estudiar|limpiar|reparar|reservar|sacar|recordar';
const action = new RegExp(`\\b(?:${verbs})\\b`, 'i');
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const temporalPattern = /\b(?:hoy|pasado ma[nñ]ana|ma[nñ]ana|en \d+ d[ií]as?|dentro de \d+ d[ií]as?|(?:(?:el|este|pr[oó]ximo|siguiente) )*(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)(?: que viene| siguiente| de la (?:pr[oó]xima|siguiente) semana| de la semana que viene)?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2} de (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?: de \d{4})?)\b/gi;
const hourPattern = /\b(?:(?:a m[aá]s tardar |antes de )?a? ?las? )?(?:\d{1,2}:\d{2}|(?:\d{1,2}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?: y (?:media|cuarto))?)(?:\s*(?:a\.?m\.?|p\.?m\.?)| de la (?:ma[nñ]ana|tarde|noche|madrugada))?\b/gi;
// Remove connectors only when attached to an actual date, never "para el cliente".
const temporalPhrase = new RegExp(`\\b(?:(?:para|hasta)\\s+)?(?:(?:a m[aá]s tardar|como m[aá]ximo|m[aá]ximo|antes de)\\s+)?(?:el\\s+)?(?:d[ií]a(?:\\s+de)?\\s+)?${temporalPattern.source}(?:\\s+(?:como\\s+)?m[aá]ximo)?`, 'gi');

export type TaskCandidate = {
  key: string; title: string; category: string; priority: 'LOW' | 'NORMAL' | 'HIGH';
  dueOn: string | null; plannedOn: string | null; timing: TaskTiming | null;
  description: string; warnings: string[];
};
export type ConversationResult = { originalText: string; candidates: TaskCandidate[]; notices: string[]; requiresReview: boolean };

function stripTemporal(value: string): string {
  return value.replace(hourPattern, match => /\b(?:las?|am|pm|tarde|noche|ma[nñ]ana|madrugada)\b|:/.test(match.toLowerCase()) ? '' : match)
    .replace(temporalPhrase, '').replace(/\ba m[aá]s tardar\b|\bantes de\b/gi, '')
    .replace(/\s+/g, ' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '').trim();
}

function isActionIntroduction(value: string): boolean {
  const prefix = stripTemporal(normalize(value)).trim();
  return /^(?:(?:oye|bueno|pues|este|eh|tengo que|hay que|me falta|necesito|debo|quiero|recuerdame(?: que)?|acuerdate(?: de| que)?|tengo (?:\d+|un|uno|dos|tres|cuatro|cinco|varios) pendientes?|(?:el )?(?:primero|segundo|tercero|cuarto)(?: pendiente)?(?: es)?)[\s,:.-]*)*$/.test(prefix);
}

function findAction(value: string): RegExpExecArray | null {
  const text = normalize(value);
  const known = action.exec(text);
  // A new infinitive can be an action without adding it to a dictionary, but only
  // at the start or after an explicit capture/date introduction, not inside a noun.
  for (const match of text.matchAll(/\b(?:[\p{L}]+(?:ar|er|ir)(?:me|te|se|le|les|lo|la|los|las)?|ir)\b/gu)) {
    if (known && match.index! >= known.index) break;
    if (/^(?:ayer|taller|tener|poder|deber|querer|haber|ser)$/.test(match[0])) continue;
    if (isActionIntroduction(text.slice(0, match.index))) return match;
  }
  return known;
}

function segments(text: string): Array<{ text: string; group: number }> {
  const chunks = text.split(/\s*;\s*|\n+|\s+pero\s+(?=(?:me falta|tengo que|hay que)\b)|,\s*pero\s*|[.!?]\s+(?=[A-ZÁÉÍÓÚ])/u);
  const result: Array<{ text: string; group: number }> = [];
  for (const [group, chunk] of chunks.entries()) {
    const boundaries = [...chunk.matchAll(/\s+y(?:\s+tambi[eé]n)?\s+|,\s*(?:adem[aá]s|tambi[eé]n)\s+|(?:,\s*|\s+)(?:y\s+)?el\s+(?:segundo|tercero|cuarto)(?:\s+pendiente)?(?:\s+es)?(?:\s*:\s*|\s+)/gi)];
    let start = 0;
    for (const boundary of boundaries) {
      const right = chunk.slice(boundary.index! + boundary[0].length);
      const nextAction = findAction(right);
      if (!nextAction) continue;
      const prefix = right.slice(0, nextAction.index);
      if (prefix.length > 130 || !isActionIntroduction(prefix)) continue;
      result.push({ text: chunk.slice(start, boundary.index).trim(), group });
      start = boundary.index! + boundary[0].length;
    }
    result.push({ text: chunk.slice(start).trim(), group });
  }
  return result.filter(part => Boolean(part.text));
}

export function interpretConversation(originalText: string, timezone: string, now = new Date()): ConversationResult {
  const candidates: TaskCandidate[] = [];
  const notices: string[] = [];
  const source = originalText.trim();
  if (!source) return { originalText, candidates, notices, requiresReview: false };
  if (source.length > 6000) return { originalText, candidates, notices: ['Divide el texto en fragmentos de hasta 6,000 caracteres.'], requiresReview: true };
  const parts = segments(source);
  let sharedDate: string | null = null;
  let sharedPrefix = '';
  let reviewed = false;
  for (let index = 0; index < parts.length; index++) {
    let clause = parts[index].text.trim().replace(/,\s*(?:este|pues|eh|mmm|bueno)\s*,/gi, ' ');
    const isGroupStart = index === 0 || parts[index].group !== parts[index - 1].group;
    if (isGroupStart) { sharedDate = null; sharedPrefix = ''; }
    const groupHasMultiple = parts.filter(part => part.group === parts[index].group).length > 1;
    const normalized = normalize(clause);
    if (/^(?:ya (?:pague|compre|envie|hice|termine|resolvi|cancele)|ya no|no (?:tengo que|voy a|hace falta))\b/.test(normalized)) { reviewed = true; continue; }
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
    if (/^no\s+/.test(normalize(clause))) { reviewed = true; continue; }
    const prefix = match ? clause.slice(0, match.index) : '';
    const own = interpretTask(clause, timezone, now);
    if (isGroupStart && groupHasMultiple && prefix) {
      sharedDate = detectDate(normalize(prefix), todayIn(timezone, now)).value;
      sharedPrefix = sharedDate ? prefix : '';
    }
    const context = condition ? `${condition} ${clause}` : clause;
    const interpretation = interpretTask(context, timezone, now);
    const date = interpretation.date?.value ?? sharedDate;
    const explicitDeadline = hasExplicitDeadline(normalize(context));
    const conversationalPlanning = Boolean(prefix && detectDate(normalize(prefix), todayIn(timezone, now)).value) || Boolean(sharedPrefix && !own.date) || groupHasMultiple;
    const dateField = explicitDeadline ? 'dueOn' : conversationalPlanning ? 'plannedOn' : interpretation.date?.field ?? 'plannedOn';
    let title = match ? clause.slice(match.index) : clause;
    const recurrence = interpretation.signals.recurrence ? title.match(/\bcada\b.*|\b(?:todos los|diariamente|semanalmente|mensualmente)\b.*/i)?.[0] : undefined;
    if (recurrence) title = title.replace(recurrence, '');
    const uncertainDate = interpretation.hints.some(hint => hint.startsWith('La referencia de fecha'));
    title = (uncertainDate ? title : stripTemporal(title)).replace(/\b(?:urgente|prioridad alta)\b/gi, '').replace(/\s+/g, ' ').trim();
    if (!title || title.length > 200) { notices.push('Una acción necesita un título más corto para poder guardarse.'); reviewed = true; continue; }
    title = title[0].toLocaleUpperCase('es') + title.slice(1);
    const clock = interpretation.signals;
    const timing = taskTimingSchema.parse({
      timezone, reminderRequested: /\b(?:recuerdame|acuerdate|recordatorio|avisame)\b/.test(normalize(parts[index].text)),
      ...(clock.time ? { [dateField === 'dueOn' ? 'dueTime' : 'plannedTime']: clock.time } : {}),
      ...(explicitDeadline ? { dueRelation: 'BEFORE' } : {}),
      ...(condition ? { condition } : {}), ...(recurrence ? { recurrenceText: recurrence } : {}),
    });
    const warnings: string[] = [];
    if (uncertainDate) warnings.push('La fecha no es exacta. Conservamos la expresión sin elegir un día.');
    if (clock.timeAmbiguous) warnings.push('Hora sin am/pm: puedes aclararla o conservar la expresión sin programar avisos.');
    if (condition) warnings.push('La condición se conservará; la app no puede comprobar si se cumplió.');
    if (recurrence) warnings.push('Repetición detectada; todavía no se ejecuta automáticamente.');
    if (timing.reminderRequested) warnings.push('Recordatorio solicitado; aún no existe entrega de notificaciones.');
    if (clock.timeAmbiguous) {
      // Preserve unresolved clock words: they must not vanish when the title is shortened.
      const expression = parts[index].text.match(/\b(?:antes de las?|a las?)\s+(?:\w+)(?: y (?:media|cuarto))?/i)?.[0];
      if (expression && !normalize(title).includes(normalize(expression))) title = `${title} (${expression})`;
    }
    if (title.length > 200) { notices.push('Una acción excede el tamaño permitido; revisa el texto original.'); continue; }
    candidates.push({ key: `candidate-${index}`, title, category: interpretation.category, priority: interpretation.priority ?? 'NORMAL', dueOn: dateField === 'dueOn' ? date : null, plannedOn: dateField === 'plannedOn' ? date : null, timing, description: '', warnings });
  }
  if (!candidates.length && !notices.length) notices.push('No detecté una acción pendiente con suficiente claridad. Puedes ajustar el texto.');
  return { originalText, candidates, notices, requiresReview: reviewed || candidates.length !== 1 || parts.length > 1 };
}
