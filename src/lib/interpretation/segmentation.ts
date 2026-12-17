import { detectReminderLead } from './reminder-lead';
import { actionWordPattern, findAction, hasTemporalExpression, isActionIntroduction, isClauseIntroduction, normalize, stripTemporal } from './spanish';

export type Clause = { text: string; start: number; end: number; group: number; inferred?: boolean };

// Discourse markers propose a boundary. An action head on the right must confirm
// it; a conjunction inside an object or purpose does not create another task.
const connectors = /\s*[,;]|\n+|[.!?](?:\s+|$)|\s+(?:(?:y\s+)?(?:as[ií]\s+como(?:\s+tambi[eé]n)?|adem[aá]s(?:\s+de\s+eso)?|aparte(?:\s+de\s+eso)?|tambi[eé]n|de\s+paso|por\s+otro\s+lado|otra\s+cosa(?:\s+es)?|por\s+[uú]ltimo|finalmente|luego)|y(?:\s+tambi[eé]n)?|pero(?:\s+tambi[eé]n)?)\s+|\s+(?:y\s+)?(?:el\s+)?(?:segund[oa]|tercer[oa]?|cuart[oa]|quint[oa]|sext[oa])(?:\s+pendiente)?(?:\s+es)?(?:\s*:\s*|\s+)/gi;

function protectedOffsets(source: string): Set<number> {
  const offsets = new Set<number>();
  const quotes: Record<string, string> = { '"': '"', "'": "'", '“': '”', '«': '»' };
  let closingQuote = '';
  let depth = 0;
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (closingQuote || depth) offsets.add(index);
    if (closingQuote) { if (char === closingQuote) closingQuote = ''; continue; }
    if (char === "'" && /\p{L}/u.test(source[index - 1] ?? '') && /\p{L}/u.test(source[index + 1] ?? '')) continue;
    if (quotes[char]) closingQuote = quotes[char];
    else if (char === '(') depth++;
    else if (char === ')') depth = Math.max(0, depth - 1);
  }
  return offsets;
}

export function segmentConversation(source: string): Clause[] {
  const boundaries = [...source.matchAll(connectors)];
  const clauses: Clause[] = [];
  const protectedText = protectedOffsets(source);
  let start = 0;
  let group = 0;
  for (const boundary of boundaries) {
    const cut = boundary.index!;
    if (cut < start || protectedText.has(cut)) continue;
    const end = cut + boundary[0].length;
    const right = source.slice(end);
    if (!right.trim()) continue;
    // A reminder modifier belongs to the preceding task, even when a later
    // clause contains an action head. Do not split at 'y avísame ... antes'.
    const reminderPrefix = normalize(right).trim().match(/^(?:avisame|recuerdame|notificame)\s+[^,;.!?\n]*?\bantes\b/);
    if (reminderPrefix && detectReminderLead(reminderPrefix[0]).minutes !== null) continue;
    const head = findAction(right);
    const marker = normalize(boundary[0]).trim();
    const hard = /[;.!?\n]/.test(marker);
    const prefix = head ? right.slice(0, head.index) : '';
    const introducesAction = Boolean(head && isClauseIntroduction(prefix));
    // Keep a condition and a temporal correction together, including its comma.
    const left = normalize(source.slice(start, cut)).trim();
    if (!hard && isActionIntroduction(left)) continue;
    const conditional = /^si\b/.test(left) && /^(?:recuerdame|acuerdate)/.test(normalize(right).trim());
    const correction = /^(?:no\s*,?\s*(?:mejor\b)?|mejor\b)/.test(normalize(right).trim()) && !introducesAction;
    if (conditional || correction) continue;
    if (!hard && !introducesAction) continue;
    if (!source.slice(start, cut).trim()) { start = end; continue; }
    clauses.push({ text: source.slice(start, cut).trim(), start, end: cut, group });
    // Only a plain coordinated list shares an initial day. Independent discourse
    // or a new temporal prefix starts a new scope; clock times never propagate.
    const coordinate = /^(?:y(?: tambien)?|asi como(?: tambien)?)$/.test(marker);
    const hasOwnTemporalPrefix = prefix.trim() !== stripTemporal(prefix).trim();
    if (hard || !coordinate || hasOwnTemporalPrefix || /^si\b/.test(normalize(prefix).trim())) group++;
    start = end;
  }
  if (source.slice(start).trim()) clauses.push({ text: source.slice(start).trim(), start, end: source.length, group });
  // A second pass handles omitted conjunctions conservatively. Two independent
  // temporal adjuncts and a completed object are evidence; a serial verb alone
  // ("mandarle facturar") or a delegation/purpose is not a new task.
  const result: Clause[] = [];
  let scope = -1;
  let previousGroup = -1;
  for (const clause of clauses) {
    if (clause.group !== previousGroup) scope++;
    previousGroup = clause.group;
    const text = normalize(source.slice(clause.start, clause.end));
    let localStart = 0;
    let inferred = false;
    for (const head of text.matchAll(actionWordPattern)) {
      if (protectedText.has(clause.start + head.index!)) continue;
      if (findAction(text.slice(head.index))?.index !== 0) continue;
      const left = text.slice(localStart, head.index).trim();
      const first = findAction(left);
      if (!first || /^(?:pedir|mandar|solicitar|ayudar|ensenar|recordar)/.test(first[0])) continue;
      if (!/\b(?:hoy|manana|lunes|martes|miercoles|jueves|viernes|sabado|domingo|tarde|noche|madrugada|\d{2}:\d{2}|\d{4}-\d{2}-\d{2})\s*$/.test(left)) continue;
      const object = stripTemporal(left.slice(first.index + first[0].length)).trim();
      if (object.replace(/[^\p{L}]/gu, '').length < 3 || /\b(?:para|sin|a fin de)\s+.*(?:ar|er|ir)\b/.test(object)) continue;
      if (!hasTemporalExpression(text.slice(head.index))) continue;
      const cut = clause.start + head.index!;
      result.push({ text: source.slice(clause.start + localStart, cut).trim(), start: clause.start + localStart, end: cut, group: scope, ...(inferred ? { inferred } : {}) });
      localStart = head.index!; inferred = true; scope++;
    }
    const start = clause.start + localStart;
    result.push({ text: source.slice(start, clause.end).trim(), start, end: clause.end, group: scope, ...(inferred ? { inferred } : {}) });
  }
  return result;
}
