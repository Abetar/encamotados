'use client';
import { clearThoughtDrafts } from '@/lib/thought-outbox';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { NotificationPreferences } from './notification-preferences';
import { revokeLocalPush } from '@/lib/push-client';
import { PillSelect } from './pill-select';
import { Clock3 } from 'lucide-react';
export function Preferences({ timezone, ownerId }: { timezone: string; ownerId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [selectedTimezone, setSelectedTimezone] = useState(timezone);
  async function update(method: string, body: unknown) {
    setBusy(true); setMessage('');
    try {
      const result = await fetch('/api/account', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!result.ok) throw new Error((await result.json()).error);
      if (method === 'DELETE') { try { clearThoughtDrafts(ownerId); } catch {}  await revokeLocalPush().catch(() => {}); await signOut({ callbackUrl: '/' }); }
      else { setMessage('Preferencias guardadas.'); router.refresh(); }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Revisa tu conexión'); }
    finally { setBusy(false); }
  }
  return <div className="settings-stack"><section className="settings-card"><div className="settings-card-heading"><span className="settings-symbol" aria-hidden="true"><Clock3 size={21}/></span><div><h2>Tu horario</h2><p>Para que hoy signifique lo mismo para los dos.</p></div></div><form onSubmit={event => { event.preventDefault(); void update('PATCH', { timezone: new FormData(event.currentTarget).get('timezone') }); }}><label>Zona horaria<PillSelect name="timezone" label="Zona horaria" value={selectedTimezone} onChange={setSelectedTimezone} options={[...new Set([timezone, ...Intl.supportedValuesOf('timeZone')])].sort().map(value => ({ value, label: value.replaceAll('_', ' ') }))} /></label><div className="settings-form-footer"><small>Español de México</small><button className="button primary" disabled={busy}>Guardar horario</button></div></form>{message && <p role="status" className="settings-feedback">{message}</p>}</section><NotificationPreferences/><section className="settings-card settings-inline-card"><div><h2>Tus datos, contigo</h2><p>Llévate una copia de tu perfil, pendientes y pensamientos.</p></div><a href="/api/account" className="button secondary" download>Exportar datos</a></section><details className="settings-card settings-danger"><summary>Eliminar mi cuenta</summary><p>Se eliminarán tu perfil, sesiones, pendientes y pensamientos de forma permanente. Escribe ELIMINAR para confirmar.</p><label>Confirmación<input value={confirmation} onChange={e => setConfirmation(e.target.value)} autoComplete="off"/></label><button className="button secondary danger" disabled={busy || confirmation !== 'ELIMINAR'} onClick={() => void update('DELETE', { confirmation })}>Eliminar cuenta y pendientes</button></details></div>;
}
