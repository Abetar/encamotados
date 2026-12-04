const hours: Record<string, number> = {
  una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6,
  siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12,
  trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, veintiuna: 21, veintidos: 22, veintitres: 23,
};
export type TimeDetection = { time: string | null; relation: 'at' | 'before' | null; ambiguous: boolean; reference: string | null };

// A clock expression never supplies a missing day or activates a reminder.
export function detectTime(text: string): TimeDetection {
  const pattern = new RegExp(`\\b(antes de (?:las?|la) |a (?:las?|la) )?(\\d{1,2}|${Object.keys(hours).join('|')})(?::(\\d{2})| y (media|cuarto))?(?:\\s*(a\\.?m\\.?|p\\.?m\\.?)| de la (manana|tarde|noche|madrugada))?\\b`, 'g');
  const found: TimeDetection[] = [];
  for (const match of text.matchAll(pattern)) {
    if (!match[1] && match[3] === undefined && !match[5]) continue; // Not a clock: "en dos días", prices, etc.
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
    found.push({ time: ambiguous ? null : `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`, relation, ambiguous, reference: match[0] });
  }
  if (/\b(?:al|a las? doce del) mediodia\b/.test(text)) found.push({ time: '12:00', relation: 'at', ambiguous: false, reference: 'mediodía' });
  if (/\ba medianoche\b/.test(text)) found.push({ time: '00:00', relation: 'at', ambiguous: false, reference: 'medianoche' });
  if (found.length > 1) return { time: null, relation: null, ambiguous: true, reference: 'varias horas' };
  return found[0] ?? { time: null, relation: null, ambiguous: false, reference: null };
}
