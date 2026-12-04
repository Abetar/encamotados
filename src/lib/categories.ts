export const categories = ['Casa', 'Finanzas', 'Chamba', 'Salud', 'Compras', 'Familia', 'Mascotas', 'Personal', 'Otros'] as const;

// Match whole words after normalizing accents. Specific subjects outrank generic verbs.
const rules: ReadonlyArray<{ category: typeof categories[number]; pattern: RegExp; weight: number }> = [
  { category: 'Mascotas', pattern: /\b(veterinari[oa]|mascota|perr[oa]|gat[oa]|croquetas|desparasitacion)\b/, weight: 4 },
  { category: 'Casa', pattern: /\b(renta|alquiler|hipoteca|plomero|electricista|limpieza|lavanderia|internet|predial|recibo de luz|recibo de agua|recibo del gas)\b/, weight: 3 },
  { category: 'Salud', pattern: /\b(medic[oa]|dentista|medicamento|consulta|terapia|analisis|hospital|vacuna|gimnasio)\b/, weight: 2 },
  { category: 'Finanzas', pattern: /\b(tarjeta|credito|banco|impuesto|sat|deuda|reembolso|ahorro|inversion|transferencia|factura|facturar(?:le|les)?|facturacion|cobrar(?:le|les)?|contad[oa]r|suscripcion|suscripciones|netflix|spotify|streaming)\b/, weight: 2 },
  { category: 'Chamba', pattern: /\b(cliente|cotizacion|propuesta|reunion|entrega|oficina|trabajo|reporte|presentacion|proyecto|contrato)\b/, weight: 2 },
  { category: 'Familia', pattern: /\b(mama|papa|abuela|abuelo|hij[oa]s?|escuela|colegio|familia|pareja)\b/, weight: 2 },
  { category: 'Personal', pattern: /\b(pasaporte|ine|licencia|leer|libro|cumpleanos|viaje|curso|estudiar)\b/, weight: 1 },
  { category: 'Compras', pattern: /\b(comprar|compra|pedir|despensa|supermercado|cafe|ropa|zapatos)\b/, weight: 1 },
];

export function recommendCategory(title: string): typeof categories[number] {
  const normalized = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let result: typeof categories[number] = 'Otros';
  let score = 0;
  for (const rule of rules) {
    if (rule.weight > score && rule.pattern.test(normalized)) {
      result = rule.category;
      score = rule.weight;
    }
  }
  return result;
}
