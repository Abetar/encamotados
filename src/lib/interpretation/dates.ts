export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function civilDate(year: number, month: number, day: number): string | null {
  if (year < 1900 || year > 9999) return null;
  const value = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : null;
}

const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const weekdays = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const deadlineDate = `(?:hoy|manana|pasado manana|${weekdays.join('|')}|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}/\\d{4}|\\d{1,2} de (?:${months.join('|')}))`;
// "Máximo tres facturas" is a quantity, not a deadline.
export function hasExplicitDeadline(text: string): boolean {
  return /\b(?:a mas tardar|antes de|fecha limite|vence|vencimiento)\b/.test(text)
    || new RegExp(`\\b(?:como )?maximo\\s+(?:(?:para|el|dia|de|este|proximo|siguiente)\\s+)*${deadlineDate}\\b|\\b${deadlineDate}\\s+(?:como )?maximo\\b`).test(text);
}
export type DateDetection = { value: string | null; reference: string | null; uncertain: boolean };

// Civil-day arithmetic avoids host timezone and DST offsets. Input is normalized Spanish.
export function detectDate(text: string, today: string): DateDetection {
  const candidates: string[] = [];
  let reference: string | null = null;
  let uncertain = false;
  function record(value: string | null, expression: string) {
    reference = expression;
    if (value) candidates.push(value); else uncertain = true;
  }
  for (const match of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) record(civilDate(+match[1], +match[2], +match[3]), match[0]);
  for (const match of text.matchAll(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g)) record(civilDate(+match[3], +match[2], +match[1]), match[0]);
  if (/\b\d{1,2}\/\d{1,2}\b/.test(text) && !/\b\d{1,2}\/\d{1,2}\/\d{4}\b/.test(text)) { uncertain = true; reference = 'fecha sin año'; }
  if (/\bpasado manana\b/.test(text)) record(addDays(today, 2), 'pasado mañana');
  // "mañana" in "por la mañana" is a time of day, not tomorrow.
  const withoutDaypart = text.replace(/\b(?:por|de|en) la manana\b/g, '').replace(/\bpasado manana\b/g, '');
  if (/\bmanana\b/.test(withoutDaypart)) record(addDays(today, 1), 'mañana');
  if (/\bhoy\b/.test(text)) record(today, 'hoy');
  const amounts: Record<string, number> = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, quince: 15 };
  for (const match of text.matchAll(/\b(?:en|dentro de) (\d{1,3}|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince) (dias?|semanas?)\b/g)) {
    record(addDays(today, (amounts[match[1]] ?? +match[1]) * (match[2].startsWith('semana') ? 7 : 1)), match[0]);
  }
  const currentYear = +today.slice(0, 4);
  for (const match of text.matchAll(new RegExp(`\\b(\\d{1,2}) de (${months.join('|')})(?: (?:de |del )?(\\d{4}))?\\b`, 'g'))) {
    const month = months.indexOf(match[2]) + 1;
    let value = civilDate(match[3] ? +match[3] : currentYear, month, +match[1]);
    if (!match[3] && value && value < today) value = civilDate(currentYear + 1, month, +match[1]);
    record(value, match[0]);
  }
  const weekdayPattern = new RegExp(`\\b(?:(?:el|este|proximo|siguiente) )*(${weekdays.join('|')})(?: (que viene|siguiente|de la (?:proxima|siguiente) semana|de la semana que viene))?\\b`, 'g');
  for (const match of text.matchAll(weekdayPattern)) {
    const current = new Date(`${today}T12:00:00Z`).getUTCDay();
    const target = weekdays.indexOf(match[1]);
    const offset = (target - current + 7) % 7;
    const nextCalendarWeek = match[2]?.startsWith('de la ');
    // A weekday means the next occurrence; explicit "este" can refer to today.
    const days = nextCalendarWeek ? 7 - ((current + 6) % 7) + ((target + 6) % 7)
      : offset || (/\beste\b/.test(match[0]) ? 0 : 7);
    record(addDays(today, days), match[0]);
  }
  if (new RegExp(`\\b(?:en|para) (${months.join('|')})\\b`).test(text) && !candidates.length) {
    uncertain = true; reference = 'mes sin día';
  }
  const withoutWeekdays = text.replace(weekdayPattern, '');
  if (/\b(la (?:proxima|siguiente) semana|la semana que viene|fin de mes|al rato|luego|pronto|proximo mes)\b/.test(withoutWeekdays)) { uncertain = true; reference = 'referencia sin día exacto'; }
  const unique = [...new Set(candidates)];
  if (unique.length && /\b(no (?:(?:es para|el|para|este|proximo|siguiente) )*(?:manana|hoy|lunes|martes|miercoles|jueves|viernes|sabado|domingo)|ayer|pasad[oa]|folio|referencia|codigo)\b/.test(text.replace(/pasado manana/g, ''))) {
    uncertain = true; reference = 'referencia ambigua';
  }
  if (unique.length > 1) { uncertain = true; reference = 'varias fechas'; }
  return { value: uncertain ? null : unique[0] ?? null, reference, uncertain };
}
