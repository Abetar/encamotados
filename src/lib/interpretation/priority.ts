/** Conservative, task-local suggestion. Explicit UI choices always win downstream. */
export function recommendPriority(title: string): 'HIGH' | null {
  const text = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/\b(?:no (?:es |tan |muy )?urgente|sin urgencia|sin prisa|prioridad (?:baja|media|normal))\b/.test(text)) return null;
  if (/\burgente\b|\bprioridad alta\b/.test(text)) return 'HIGH';
  const finance = /\b(?:cobrar(?:les?|me|nos)?|cobros?|cobranza|factur(?:as?|ar(?:les?|me|nos)?|acion))\b/g;
  for (const match of text.matchAll(finance)) {
    const before = text.slice(Math.max(0, match.index - 55), match.index);
    if (!/\b(?:no|sin)\s+(?:(?:necesito|quiero|debo|hay que|tengo que|una|la|las|el|los)\s+)*$/.test(before)) return 'HIGH';
  }
  return null;
}
