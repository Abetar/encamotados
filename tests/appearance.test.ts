import { describe, expect, it } from 'vitest';
import { defaultAppearance, readAppearance } from '../src/lib/appearance';
describe('personalización local', () => {
  it('recupera valores seguros si el almacenamiento está vacío o dañado', () => {
    for (const value of [null, '{', 'null', '[]', '42']) expect(readAppearance(value)).toEqual(defaultAppearance);
  });
  it('acepta solo fotos raster re-encodeadas y colores conocidos', () => {
    expect(readAppearance(JSON.stringify({ accent: 'rose', overlay: 60, wallpaper: 'data:image/jpeg;base64,YQ==' }))).toEqual({ accent: 'rose', overlay: 60, wallpaper: 'data:image/jpeg;base64,YQ==' });
    for (const wallpaper of ['https://example.com/photo.jpg', 'data:image/svg+xml;base64,YQ==', 'url(x)', 'data:image/jpeg;base64,' + 'A'.repeat(950_000)]) expect(readAppearance(JSON.stringify({ accent: 'unknown', wallpaper })).wallpaper).toBeNull();
  });
  it('limita la intensidad y no permite valores inválidos del almacenamiento', () => {
    expect(readAppearance('{"overlay":0}').overlay).toBe(35); expect(readAppearance('{"overlay":999}').overlay).toBe(100);
    expect(readAppearance('{"overlay":"low","accent":"unknown"}')).toEqual(defaultAppearance);
  });
});
