'use client';
import { useEffect, useRef, useState } from 'react';
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export function PwaControls() {
  const [offline, setOffline] = useState(false), [waiting, setWaiting] = useState<ServiceWorker | null>(null), [install, setInstall] = useState<InstallEvent | null>(null);
  const updating = useRef(false);
  useEffect(() => {
    const connection = () => setOffline(!navigator.onLine); connection();
    const prompt = (event: Event) => { event.preventDefault(); let dismissed = 0; try { dismissed = Number(localStorage.getItem('encamotados-install-dismissed')); } catch {} if (Date.now() - dismissed > 30 * 86400_000) setInstall(event as InstallEvent); };
    const installed = () => setInstall(null);
    const changed = () => { if (updating.current) location.reload(); };
    window.addEventListener('online', connection); window.addEventListener('offline', connection); window.addEventListener('beforeinstallprompt', prompt); window.addEventListener('appinstalled', installed);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(registration => {
        if (registration.waiting) setWaiting(registration.waiting);
        registration.addEventListener('updatefound', () => { const worker = registration.installing; worker?.addEventListener('statechange', () => { if (worker.state === 'installed' && navigator.serviceWorker.controller) setWaiting(worker); }); });
      }).catch(() => {});
      navigator.serviceWorker.addEventListener('controllerchange', changed);
    }
    return () => { window.removeEventListener('online', connection); window.removeEventListener('offline', connection); window.removeEventListener('beforeinstallprompt', prompt); window.removeEventListener('appinstalled', installed); navigator.serviceWorker?.removeEventListener('controllerchange', changed); };
  }, []);
  if (!offline && !waiting && !install) return null;
  return <aside className="pwa-tools" aria-label="Estado de la aplicación">{offline ? <span role="status">Sin conexión. Conservamos tu borrador abierto; reintenta al volver internet.</span> : waiting ? <button onClick={() => {
    const dirty = Boolean(document.querySelector('dialog[open]')) || [...document.querySelectorAll<HTMLTextAreaElement>('textarea[name="title"]')].some(field => field.value.trim());
    if (dirty && !confirm('La actualización recargará la página. Copia o guarda tu borrador antes de continuar. ¿Recargar?')) return;
    updating.current = true; waiting.postMessage({ type: 'ACTIVATE_UPDATE' });
  }}>Actualizar aplicación</button> : <><button onClick={async () => { await install?.prompt(); const choice = await install?.userChoice; if (choice?.outcome === 'dismissed') { try { localStorage.setItem('encamotados-install-dismissed', String(Date.now())); } catch {} } setInstall(null); }}>Instalar Encamotados</button><button aria-label="Ocultar instalación durante un mes" onClick={() => { try { localStorage.setItem('encamotados-install-dismissed', String(Date.now())); } catch {} setInstall(null); }}>×</button></>}</aside>;
}
