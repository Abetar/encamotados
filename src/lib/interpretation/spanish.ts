import { detectReminderLead } from './reminder-lead';
import { removeClockExpressions } from './times';
const verbs = 'comprar(?:le|les)?|pagar|cobrar(?:le|les)?|enviar|llevar|llamar(?:le)?|revisar|hacer|realizar|facturar|redactar|contactar|actualizar|organizar|tramitar|registrar|programar|renovar|preguntar(?:le)?|recoger|agendar|pedir(?:le)?|preparar|buscar|entregar|devolver|cancelar|solicitar|esperar|confirmar|visitar|hablar|terminar|estudiar|limpiar|reparar|reservar|sacar|recordar';
const action = new RegExp(`\\b(?:${verbs})\\b`, 'i');
export const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const actionWordPattern = /\b(?:[\p{L}]+(?:ar|er|ir)(?:me|te|se|le|les|lo|la|los|las)?|ir)\b/gu;
export const hasTemporalExpression = (value: string) => Boolean(value.match(temporalPattern));
const temporalPattern = /\b(?:hoy|pasado ma[nñ]ana|ma[nñ]ana|en \d+ d[ií]as?|dentro de \d+ d[ií]as?|(?:(?:el|este|pr[oó]ximo|siguiente) )*(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)(?: que viene| siguiente| de la (?:pr[oó]xima|siguiente) semana| de la semana que viene)?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2} de (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?: de \d{4})?)\b/gi;
// Remove connectors only when attached to an actual date, never "para el cliente".
const temporalPhrase = new RegExp(`\\b(?:(?:para|hasta|del|de|el)\\s+)*(?:(?:a m[aá]s tardar|como m[aá]ximo|m[aá]ximo|antes de)\\s+)?(?:el\\s+)?(?:d[ií]a(?:\\s+de)?\\s+)?${temporalPattern.source}(?:\\s+(?:como\\s+)?m[aá]ximo)?`, 'gi');

export function stripTemporal(value: string): string {
  return removeClockExpressions(detectReminderLead(value).text)
    .replace(temporalPhrase, '').replace(/\ba m[aá]s tardar\b|\bantes de\b/gi, '')
    .replace(/\s+/g, ' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '').trim();
}

export function isActionIntroduction(value: string): boolean {
  const prefix = stripTemporal(normalize(value)).trim();
  return /^(?:(?:oye|bueno|pues|este|eh|ah|por favor|tengo que|hay que|me falta|me toca|me urge|me hace falta|tengo pendiente|necesito|debo|quiero|voy a|no se me (?:olvide|pase)|recuerdame(?: que)?|acuerdate(?: de| que)?|tengo (?:\d+|un|uno|dos|tres|cuatro|cinco|varios) pendientes?|(?:el )?(?:primer[oa]?|segund[oa]|tercer[oa]?|cuart[oa]|quint[oa]|sext[oa])(?: pendiente)?(?: es)?)[\s,:.-]*)*$/.test(prefix);
}

// These change the meaning of the action and must survive until interpretation.
export function isClauseIntroduction(value: string): boolean {
  const prefix = normalize(value);
  const conditional = /^si\b.*?\b(?:recuerdame|acuerdate de)\s*/.exec(prefix);
  const local = conditional ? prefix.slice(conditional[0].length) : stripTemporal(prefix);
  return isActionIntroduction(local.replace(/^(?:ya no|no (?:tengo que|voy a|hace falta)|no|ya (?:pague|compre|envie|hice|termine|resolvi|cancele))\s*/i, ''));
}

export function findAction(value: string): RegExpExecArray | null {
  const text = normalize(value);
  const known = action.exec(text);
  // A new infinitive can be an action without adding it to a dictionary, but only
  // at the start or after an explicit capture/date introduction, not inside a noun.
  for (const match of text.matchAll(actionWordPattern)) {
    if (known && match.index! >= known.index) break;
    if (/^(?:ayer|taller|tener|poder|deber|querer|haber|ser)$/.test(match[0])) continue;
    if (isClauseIntroduction(text.slice(0, match.index))) return match;
  }
  return known;
}
