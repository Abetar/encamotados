'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Palette, RotateCcw, X } from 'lucide-react';
import { accents, appearanceKey, defaultAppearance, prepareWallpaper, readAppearance, type Appearance } from '@/lib/appearance';

export function Personalization() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [saved, setSaved] = useState<Appearance>(defaultAppearance), [draft, setDraft] = useState<Appearance>(defaultAppearance);
  const [open, setOpen] = useState(false), [notice, setNotice] = useState('');
  useEffect(() => { try { const value = readAppearance(localStorage.getItem(appearanceKey)); setSaved(value); setDraft(value); } catch {} }, []);
  useEffect(() => {
    const app = trigger.current?.closest<HTMLElement>('.everyday-app'); if (!app) return;
    app.dataset.accent = draft.accent;
    app.style.setProperty('--wallpaper', draft.wallpaper ? `url("${draft.wallpaper}")` : 'none');
    app.style.setProperty('--wallpaper-overlay', `${draft.overlay}%`);
  }, [draft]);
  function cancel() { setDraft(saved); setOpen(false); }
  return <>
    <button ref={trigger} type="button" className="icon-button" aria-label="Personalizar mi espacio" title="Personalizar mi espacio" onClick={() => { setNotice(''); setDraft(saved); setOpen(true); }}><Palette size={21}/></button>
    <span className="sr-only" role="status">{notice}</span>
    {open && <AppearanceDialog value={draft} onChange={setDraft} onCancel={cancel} onSave={() => {
      try { localStorage.setItem(appearanceKey, JSON.stringify(draft)); setSaved(draft); setOpen(false); setNotice('Tu espacio está listo.'); return ''; }
      catch { return 'No pudimos guardar en este navegador. Prueba quitar el fondo o liberar espacio e inténtalo otra vez.'; }
    }}/>}
  </>;
}
function AppearanceDialog({ value, onChange, onCancel, onSave }: { value: Appearance; onChange: (next: Appearance) => void; onCancel: () => void; onSave: () => string }) {
  const dialog = useRef<HTMLDialogElement>(null), upload = useRef(0);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { dialog.current?.showModal(); return () => { upload.current++; }; }, []);
  async function choose(file?: File) {
    if (!file) return; const request = ++upload.current; setBusy(true); setError('');
    try { const wallpaper = await prepareWallpaper(file); if (request === upload.current) onChange({ ...value, wallpaper }); }
    catch (cause) { if (request === upload.current) setError(cause instanceof Error ? cause.message : 'No pudimos abrir la imagen. Prueba otra foto.'); }
    finally { if (request === upload.current) setBusy(false); }
  }
  return <dialog ref={dialog} className="task-dialog appearance-dialog" aria-labelledby="appearance-title" onCancel={event => { event.preventDefault(); onCancel(); }}>
    <div className="dialog-heading"><div><span className="appearance-eyebrow"><Palette size={16}/>A tu manera</span><h2 id="appearance-title">Dale tu toque.</h2></div><button type="button" className="icon-button" aria-label="Cerrar personalización" onClick={onCancel}><X size={21}/></button></div>
    <p className="appearance-intro">Un espacio que se sienta tuyo. Los cambios se ven al momento.</p>
    <div className="appearance-preview" aria-label="Vista previa de tu espacio" style={{ backgroundImage: value.wallpaper ? `linear-gradient(color-mix(in srgb, var(--surface) ${value.overlay}%, transparent), color-mix(in srgb, var(--surface) ${value.overlay}%, transparent)), url("${value.wallpaper}")` : undefined }}><span className="appearance-preview-caption">Así se verá tu espacio</span><div className="appearance-preview-task"><span className="appearance-preview-check"><Check size={13}/></span><span>Un pendiente a la vez.<small>Todo un poquito más a tu gusto.</small></span></div></div>
    <fieldset className="appearance-section" disabled={busy}><legend>Tu color</legend><div className="accent-options">{accents.map(accent => <button key={accent.id} type="button" className={`accent-option ${value.accent === accent.id ? 'selected' : ''}`} aria-pressed={value.accent === accent.id} onClick={() => onChange({ ...value, accent: accent.id })}><span style={{ background: accent.color }}>{value.accent === accent.id && <Check size={16}/>}</span>{accent.label}</button>)}</div></fieldset>
    <section className="appearance-section" aria-labelledby="wallpaper-title"><h3 id="wallpaper-title">Tu fondo</h3><p>Una foto, un paisaje o eso que te da calma.</p><div className="appearance-photo-actions"><label className={`button secondary appearance-upload ${busy ? 'is-busy' : ''}`}><ImagePlus size={18}/>{busy ? 'Preparando foto…' : value.wallpaper ? 'Cambiar foto' : 'Elegir una foto'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} aria-label="Elegir fondo de pantalla" onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; void choose(file); }}/></label>{value.wallpaper && <button type="button" className="text-button" disabled={busy} onClick={() => onChange({ ...value, wallpaper: null })}>Quitar fondo</button>}</div><small>JPG, PNG o WebP · Hasta 12 MB. Se guarda solo en este navegador.</small></section>
    <label className="appearance-section appearance-intensity">Suavizar el fondo <output htmlFor="wallpaper-intensity">{value.overlay}%</output><input id="wallpaper-intensity" aria-label="Suavizar fondo de pantalla" type="range" min="35" max="100" step="1" value={value.overlay} disabled={!value.wallpaper || busy} onChange={event => onChange({ ...value, overlay: Number(event.target.value) })}/><span><small>Más foto</small><small>Más discreto</small></span><small>{value.wallpaper ? 'Las tarjetas siempre conservan su legibilidad.' : 'Elige una foto para ajustar su intensidad.'}</small></label>
    {error && <p role="alert" className="alert">{error}</p>}
    <div className="appearance-footer"><button type="button" className="text-button" disabled={busy} onClick={() => { setError(''); onChange({ ...defaultAppearance }); }}><RotateCcw size={15}/>Restablecer</button><div><button type="button" className="text-button" onClick={onCancel}>Cancelar</button><button type="button" className="button primary" disabled={busy} onClick={() => setError(onSave())}>Guardar</button></div></div>
  </dialog>;
}
