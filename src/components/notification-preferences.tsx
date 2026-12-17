'use client';
import { useEffect, useState } from 'react';
import { preferencesOf, type ReminderPreferences } from '@/lib/automation';
import { preparePushTest, revokeLocalPush } from '@/lib/push-client';
import { Bell } from 'lucide-react';
type Config = { preferences: ReminderPreferences; devices: Array<{ id: string; label: string; createdAt: string; fingerprint?: string }>; publicKey: string | null; runnerConfigured: boolean; scheduler?: { enabled: boolean; configured: boolean } };
export function NotificationPreferences() {
  const [config, setConfig] = useState<Config | null>(null), [prefs, setPrefs] = useState(preferencesOf(null));
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [permission, setPermission] = useState(''), [supported, setSupported] = useState(false);
  const [localDeviceId, setLocalDeviceId] = useState<string | null>(null);
  const [deviceHere, setDeviceHere] = useState<boolean | null>(null), [needsInstall, setNeedsInstall] = useState(false);
  async function load() {
    const response = await fetch('/api/notifications/settings', { cache: 'no-store' }); if (!response.ok) throw new Error('No pudimos cargar los avisos.');
    const data: Config = await response.json(); setConfig(data); setPrefs(data.preferences);
    setPermission('Notification' in window ? Notification.permission : 'unsupported');
    setNeedsInstall((/iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) && !window.matchMedia('(display-mode: standalone)').matches && !(navigator as Navigator & { standalone?: boolean }).standalone);
    setLocalDeviceId(null);
    try {
      const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration('/') : undefined;
      const subscription = await registration?.pushManager?.getSubscription();
      if (!subscription) setDeviceHere(false);
      else {
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(subscription.endpoint));
        const fingerprint = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
        const device = data.devices.find(device => device.fingerprint === fingerprint);
        setDeviceHere(Boolean(device)); setLocalDeviceId(device?.id ?? null);
      }
    } catch { setDeviceHere(null); }
  }
  useEffect(() => { setSupported('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window); setPermission('Notification' in window ? Notification.permission : 'unsupported'); void load().catch(error => setMessage(error.message)); }, []);
  async function action(run: () => Promise<void>) { setBusy(true); setMessage(''); try { await run(); } catch (error) { setMessage(error instanceof Error ? error.message : 'No pudimos completar la acción.'); } finally { setBusy(false); } }
  async function enable() {
    if (!config?.publicKey || !supported) throw new Error('Este dispositivo o el servidor todavía no tienen envíos disponibles.');
    const allowed = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission; setPermission(allowed);
    if (allowed !== 'granted') throw new Error('Puedes seguir usando la app. Si quieres avisos después, cambia el permiso del sitio desde el navegador.');
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
    await navigator.serviceWorker.ready;
    const encoded = config.publicKey.replace(/-/g, '+').replace(/_/g, '/');
    const key = Uint8Array.from(atob(encoded + '='.repeat((4 - encoded.length % 4) % 4)), char => char.charCodeAt(0));
    const subscription = await registration.pushManager.getSubscription() ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key.buffer });
    const data = subscription.toJSON();
    const response = await fetch('/api/push/subscriptions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: data.endpoint, keys: data.keys, label: /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'iPhone o iPad' : /Android/.test(navigator.userAgent) ? 'Navegador Android' : 'Navegador de escritorio' }) });
    if (!response.ok) { await subscription.unsubscribe(); throw new Error((await response.json()).error); }
    await load(); setMessage('Dispositivo registrado. La entrega depende del ejecutor y del navegador.');
  }
  return <section className="settings-card"><div className="settings-card-heading"><span className="settings-symbol" aria-hidden="true"><Bell size={21}/></span><div><h2>Un recordatorio a tiempo</h2><p>Elige cómo quieres que te acompañemos.</p></div></div><p className="settings-help">Los avisos se activan solo cuando tú lo decides.</p>
    {needsInstall ? <p>En iPhone, abre Encamotados desde el ícono instalado en Inicio para activar avisos. <a href="/instalar#iphone" className="text-button purple">Ver cómo instalar</a></p> : !supported && <p>Este navegador no ofrece Web Push. Los pendientes siguen disponibles.</p>}
    {config && (!config.publicKey || !config.runnerConfigured) && <p className="alert">La programación se guarda, pero falta configurar los envíos o el ejecutor del servidor. Todavía no se garantiza entrega.</p>}
    <div className="dialog-actions"><button className="button secondary" disabled={busy || needsInstall || !supported || !config?.publicKey || permission === 'denied'} onClick={() => void action(enable)}>Activar en este dispositivo</button><button className="text-button" disabled={busy || !supported} onClick={() => void action(async () => { await revokeLocalPush(); await load(); setMessage('Avisos desactivados en este dispositivo.'); })}>Desactivar aquí</button></div>
    <p className="settings-help">Registrar el dispositivo permite recibir avisos. Para programarlos, activa los recordatorios automáticos o elige un aviso en cada pendiente.</p>
    <button type="button" className="text-button purple" disabled={busy || !localDeviceId || permission !== 'granted'} onClick={() => void action(async () => {
      const registration = await navigator.serviceWorker.getRegistration('/');
      if (!registration) throw new Error('Activa primero los avisos en este dispositivo.');
      await preparePushTest(registration);
      const response = await fetch('/api/push/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscriptionId: localDeviceId }) });
      const result = await response.json(); if (!response.ok) { if (response.status === 410) await load(); throw new Error(result.error); }
      setMessage(result.message);
    })}>Enviar prueba a este dispositivo</button>
    <p className="settings-help">La prueba es inmediata y comprueba el envío al teléfono; el horario y el ejecutor se verifican aparte.</p>
    {permission === 'denied' && <p>El permiso está bloqueado; puedes cambiarlo en la configuración del sitio. No volveremos a pedirlo automáticamente.</p>}
    <details className="settings-advanced"><summary>Personalizar mis recordatorios</summary><form onSubmit={event => { event.preventDefault(); void action(async () => { const response = await fetch('/api/notifications/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(prefs) }); if (!response.ok) throw new Error((await response.json()).error); await load(); setMessage('Preferencias guardadas. Se recalcularán los próximos avisos.'); }); }}><fieldset disabled={busy || !config} className="review-fieldset">
      <p className="settings-help">Los avisos son a la hora del pendiente. Puedes pedir anticipación en cada uno. Horario laboral en tu zona horaria. Ayuda a sugerir am/pm al capturar tareas de trabajo; siempre puedes corregirlo.</p>
      <div className="form-grid"><label>Inicio laboral<input type="time" value={prefs.workStart} onChange={e => setPrefs({ ...prefs, workStart: e.target.value })}/></label><label>Fin laboral<input type="time" value={prefs.workEnd} onChange={e => setPrefs({ ...prefs, workEnd: e.target.value })}/></label></div>
      <label className="check-option"><input type="checkbox" checked={prefs.automatic} onChange={e => setPrefs({ ...prefs, automatic: e.target.checked })}/>Recordarme automáticamente los pendientes con fecha</label>
      <div className="form-grid"><label className="check-option"><input type="checkbox" checked={prefs.recurringLeadEnabled} onChange={e => setPrefs({ ...prefs, recurringLeadEnabled: e.target.checked, leadMinutes: prefs.leadMinutes || 5 })}/>Anticipar mis pendientes recurrentes</label>{prefs.recurringLeadEnabled && <label>Minutos antes (solo recurrentes)<input type="number" min={0} max={10080} value={prefs.leadMinutes} onChange={e => setPrefs({ ...prefs, leadMinutes: +e.target.value })}/></label>}<label>Hora si solo hay fecha<input type="time" value={prefs.defaultTime} onChange={e => setPrefs({ ...prefs, defaultTime: e.target.value })}/></label></div>
      <label className="check-option"><input type="checkbox" checked={prefs.quietEnabled} onChange={e => setPrefs({ ...prefs, quietEnabled: e.target.checked })}/>Respetar horario de silencio</label>
      {prefs.quietEnabled && <div className="form-grid"><label>Desde<input type="time" value={prefs.quietStart} onChange={e => setPrefs({ ...prefs, quietStart: e.target.value })}/></label><label>Hasta<input type="time" value={prefs.quietEnd} onChange={e => setPrefs({ ...prefs, quietEnd: e.target.value })}/></label></div>}
      <label className="check-option"><input type="checkbox" checked={prefs.showContent} onChange={e => setPrefs({ ...prefs, showContent: e.target.checked })}/>Mostrar el título del pendiente en la notificación</label><p className="muted">Los avisos en silencio se trasladan al final de esa franja. Una hora aproximada o ambigua requiere elegir un aviso manual. El dispositivo puede retrasar la entrega.</p><button className="button primary">Guardar recordatorios</button>
    </fieldset></form></details>
    {config?.devices.length ? <details><summary>Dispositivos registrados ({config.devices.length}/5)</summary>{config.devices.map(device => <p key={device.id}>{device.label} <button className="text-button" disabled={busy} onClick={() => void action(async () => { const response = await fetch('/api/push/subscriptions', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: device.id }) }); if (!response.ok) throw new Error('No pudimos revocarlo.'); await load(); })}>Revocar</button></p>)}</details> : null}
    <details className="settings-advanced"><summary>¿Por qué no me llegan avisos?</summary><ul className="notification-checks">
      <li>{config?.publicKey ? 'Configuración de envío: presente.' : 'Claves de envío: faltan o no se pudieron comprobar.'}</li>
      <li>{config?.runnerConfigured ? 'Procesamiento de avisos: habilitado.' : 'Procesamiento de avisos: desactivado o sin comprobar. El servidor no enviará recordatorios automáticamente.'}</li>
      {config?.scheduler && <li>{config.scheduler.enabled ? config.scheduler.configured ? 'Programación externa: configurada.' : 'Programación externa: configuración incompleta.' : 'Programación externa: desactivada. Hace falta un ejecutor alternativo si no se usa QStash.'}</li>}
      <li>Permiso del navegador: {permission === 'granted' ? 'permitido' : permission === 'denied' ? 'bloqueado' : permission === 'default' ? 'aún no solicitado' : 'no disponible o sin comprobar'}.</li>
      <li>Este dispositivo en tu cuenta: {deviceHere === true ? 'registrado' : deviceHere === false ? 'sin registrar; pulsa Activar en este dispositivo' : 'sin comprobar'}.</li>
      <li>Recordatorios automáticos: {config?.preferences.automatic ? 'activados' : 'desactivados o sin comprobar; también puedes elegir un aviso manual en cada pendiente'}.</li>
    </ul><p>Cuando todo esté listo, prueba un aviso manual dentro de diez minutos y fuera del horario de silencio. Mantén el pendiente sin resolver hasta recibirlo.</p><p>“Antes de las 2” puede sugerirse según tu horario laboral si el contexto es de trabajo; en otros casos necesita aclaración. Usa “antes de las 14:00 de hoy” o “antes de las dos de la tarde”.</p><button type="button" className="text-button" disabled={busy} onClick={() => void action(load)}>Actualizar diagnóstico</button></details>
    <p role="status">{message}</p>
  </section>;
}
