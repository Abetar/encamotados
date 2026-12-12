const hours: Record<string, number> = {
  una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6,
  siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12,
  trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, veintiuna: 21, veintidos: 22, veintitres: 23,
};
export type WorkSchedule = { workStart: string; workEnd: string };
export const defaultWorkSchedule: WorkSchedule = { workStart: '09:00', workEnd: '18:00' };
export type TimeDetection = { time: string | null; relation: 'at' | 'before' | null; ambiguous: boolean; reference: string | null; approximate?: boolean; suggested?: boolean };
type ClockSpan = TimeDetection & { start: number; end: number };

function clockSpans(value: string): ClockSpan[] {
  const text = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const pattern = new RegExp(`\\b((?:antes de|a|alrededor de|cerca de|aproximadamente(?: a)?|aprox\\.?(?: a)?|como a|mas o menos a) (?:las?|la) )?(\\d{1,2}|${Object.keys(hours).join('|')})(?::(\\d{2})| y (media|cuarto))?(?:\\s*(a\\.?m\\.?|p\\.?m\\.?)| de la (manana|tarde|noche|madrugada))?\\b`, 'g');
  const found: ClockSpan[] = [];
  for (const match of text.matchAll(pattern)) {
    if (!match[1] && match[3] === undefined && !match[5] && !match[6]) continue; // Not "en dos días" or a price.
    let hour = hours[match[2]] ?? +match[2];
    const minute = match[3] === undefined ? match[4] === 'media' ? 30 : match[4] === 'cuarto' ? 15 : 0 : +match[3];
    if (hour > 23 || minute > 59) continue;
    const period = match[5]?.replace(/\./g, '');
    const daypart = match[6];
    const relation = match[1]?.startsWith('antes') ? 'before' : 'at';
    const is24Hour = hour > 12 || hour === 0 || (/^\d{2}$/.test(match[2]) && match[3] !== undefined);
    const ambiguous = !period && !daypart && !is24Hour;
    if (period || daypart) {
      if (hour < 1 || hour > 12) continue;
      hour = hour % 12 + (period === 'pm' || daypart === 'tarde' || daypart === 'noche' ? 12 : 0);
    }
    found.push({ time: ambiguous ? null : `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`, relation, ambiguous, reference: value.slice(match.index!, match.index! + match[0].length), start: match.index!, end: match.index! + match[0].length, ...(/^(?:alrededor|cerca|aprox|como|mas o menos)/.test(match[1] ?? '') ? { approximate: true } : {}) });
  }
  for (const match of text.matchAll(/\b(?:al|a las? doce del) mediodia\b|\ba medianoche\b/g)) {
    const overlaps = found.findIndex(span => span.start >= match.index! && span.end <= match.index! + match[0].length);
    if (overlaps >= 0) found.splice(overlaps, 1);
    found.push({ time: match[0].includes('medianoche') ? '00:00' : '12:00', relation: 'at', ambiguous: false, reference: value.slice(match.index!, match.index! + match[0].length), start: match.index!, end: match.index! + match[0].length });
  }
  return found.sort((a, b) => a.start - b.start);
}

// Shared extraction/cleanup prevents orphaned "alrededor de" in task titles.
export function removeClockExpressions(value: string): string {
  let result = value;
  for (const span of clockSpans(value).reverse()) {
    const connector = value.slice(0, span.start).match(/\bpara\s*$/i);
    result = result.slice(0, connector?.index ?? span.start) + result.slice(span.end);
  }
  return result;
}

// A clock expression never supplies a missing day or activates a reminder.
export function detectTime(text: string, schedule?: WorkSchedule): TimeDetection {
  const found = clockSpans(text);
  if (found.length > 1) return { time: null, relation: null, ambiguous: true, reference: 'varias horas' };
  if (!found.length) return { time: null, relation: null, ambiguous: false, reference: null };
  const { start: _start, end: _end, ...clock } = found[0];
  if (clock.ambiguous && schedule) {
    const normalized = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const work = /\b(?:factura(?:r(?:le|les)?)?|cotizaci(?:on|ones)|cotizar|reunion|junta|cliente|clientes|proveedor|proveedores|oficina|chamba|trabajo|nomina)\b/.test(normalized);
    const personal = /\b(?:medicina|medicamento|pastilla|dormir|despertar|fiesta|bebe|hospital)\b/.test(normalized);
    const match = clock.reference?.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(new RegExp(`(\\d{1,2}|${Object.keys(hours).join('|')})(?::(\\d{2})| y (media|cuarto))?`));
    const valid = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
    if (work && !personal && match && valid.test(schedule.workStart) && valid.test(schedule.workEnd) && schedule.workStart !== schedule.workEnd) {
      const hour = hours[match[1]] ?? +match[1];
      const minute = +(match[2] ?? (match[3] === 'media' ? 30 : match[3] === 'cuarto' ? 15 : 0));
      const minutes = (value: string) => +value.slice(0, 2) * 60 + +value.slice(3);
      const start = minutes(schedule.workStart), end = minutes(schedule.workEnd);
      const candidates = [hour % 12, hour % 12 + 12].filter(h => { const m = h * 60 + minute; return start < end ? m >= start && m < end : m >= start || m < end; });
      if (candidates.length === 1) return { ...clock, time: `${String(candidates[0]).padStart(2, '0')}:${String(minute).padStart(2, '0')}`, ambiguous: false, suggested: true };
    }
  }
  return clock;
}
