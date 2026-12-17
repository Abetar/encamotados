// Explicit per-task requests only; a duration in the task itself is not a reminder.
const numbers: Record<string, number> = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, quince: 15, veinte: 20, treinta: 30, cuarenta: 40, cuarentaycinco: 45, sesenta: 60, media: .5 };
export function detectReminderLead(source: string) {
  const text = source.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const pattern = /\b(?:avisame|recuerdame|notificame)\s+(?:con\s+)?(\d{1,5}|un[ao]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta|cuarenta y cinco|cuarenta|sesenta|media)\s+(minutos?|horas?)\s+antes\b/g;
  const quoted = [...source.matchAll(/"[^"]*"|“[^”]*”|«[^»]*»|'[^']*'/g)];
  const matches = [...text.matchAll(pattern)].filter(match => !/\bno\s*$/.test(text.slice(0, match.index)) && !quoted.some(quote => match.index! >= quote.index! && match.index! < quote.index! + quote[0].length));
  if (matches.length !== 1) return { minutes: null, text: source };
  const match = matches[0], count = numbers[match[1].replace(/ /g, '')] ?? Number(match[1]);
  const minutes = count * (match[2].startsWith('hora') ? 60 : 1);
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 10080) return { minutes: null, text: source };
  const left = source.slice(0, match.index).replace(/(?:[,;]\s*|\s+y\s*)$/, '');
  return { minutes, text: `${left} ${source.slice(match.index! + match[0].length)}`.replace(/\s+/g, ' ').trim() };
}
