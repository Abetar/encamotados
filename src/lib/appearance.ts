export const appearanceKey = 'encamotados-appearance-v1';
export const accents = [
  { id: 'camote', label: 'Camote', color: '#6b42b5' },
  { id: 'ocean', label: 'Océano', color: '#176c9b' },
  { id: 'forest', label: 'Bosque', color: '#28704f' },
  { id: 'rose', label: 'Rosa', color: '#a52f67' },
  { id: 'clay', label: 'Terracota', color: '#a64b2b' },
] as const;
export type Appearance = { accent: typeof accents[number]['id']; overlay: number; wallpaper: string | null };
export const defaultAppearance: Appearance = { accent: 'camote', overlay: 88, wallpaper: null };
export function readAppearance(raw: string | null): Appearance {
  try {
    const value: unknown = JSON.parse(raw ?? 'null');
    if (!value || typeof value !== 'object') return { ...defaultAppearance };
    const data = value as Record<string, unknown>;
    return {
      accent: accents.some(item => item.id === data.accent) ? data.accent as Appearance['accent'] : 'camote',
      overlay: typeof data.overlay === 'number' && Number.isFinite(data.overlay) ? Math.min(100, Math.max(35, Math.round(data.overlay))) : 88,
      wallpaper: typeof data.wallpaper === 'string' && data.wallpaper.length <= 950_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data.wallpaper) ? data.wallpaper : null,
    };
  } catch { return { ...defaultAppearance }; }
}
/** Local raster only: resize/re-encode rather than storing the original or uploading it. */
export async function prepareWallpaper(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Elige una foto JPG, PNG o WebP.');
  if (file.size > 12 * 1024 * 1024) throw new Error('Elige una imagen de menos de 12 MB.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image(); image.src = url;
    try { await image.decode(); } catch { throw new Error('No pudimos abrir esa imagen. Prueba otra foto JPG, PNG o WebP.'); }
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 60_000_000) throw new Error('La imagen es demasiado grande. Elige una versión más pequeña.');
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d'); if (!context) throw new Error('No pudimos preparar la foto. Prueba otra imagen.');
    context.fillStyle = '#f8f8fa'; context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [.82, .65, .45]) { const result = canvas.toDataURL('image/jpeg', quality); if (result.length <= 950_000) return result; }
    throw new Error('Esta foto ocupa demasiado. Prueba una imagen más sencilla.');
  } finally { URL.revokeObjectURL(url); }
}
