const hours: Record<string, number> = {
  una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6,
  siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12,
  trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, veintiuna: 21, veintidos: 22, veintitres: 23,
};
export type TimeDetection = { time: string | null; relation: 'at' | 'before' | null; ambiguous: boolean; reference: string | null; approximate?: boolean };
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
export function detectTime(text: string): TimeDetection {
  const found = clockSpans(text);
  if (found.length > 1) return { time: null, relation: null, ambiguous: true, reference: 'varias horas' };
  if (!found.length) return { time: null, relation: null, ambiguous: false, reference: null };
  const { start: _start, end: _end, ...clock } = found[0];
  return clock;
}
