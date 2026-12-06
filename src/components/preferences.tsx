'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { NotificationPreferences } from './notification-preferences';
import { revokeLocalPush } from '@/lib/push-client';
import { PillSelect } from './pill-select';
export function Preferences({ timezone }: { timezone: string }) {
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
      if (method === 'DELETE') { await revokeLocalPush().catch(() => {}); await signOut({ callbackUrl: '/' }); }
      else { setMessage('Preferencias guardadas.'); router.refresh(); }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Revisa tu conexión'); }
    finally { setBusy(false); }
  }
  return <><form onSubmit={event => { event.preventDefault(); void update('PATCH', { timezone: new FormData(event.currentTarget).get('timezone') }); }}><label>Zona horaria<PillSelect name="timezone" label="Zona horaria" value={selectedTimezone} onChange={setSelectedTimezone} options={[...new Set([timezone, ...Intl.supportedValuesOf('timeZone')])].sort().map(value => ({ value, label: value }))} /></label><p>Usamos esta zona para decidir qué corresponde a hoy. Idioma inicial: español de México.</p><button className="button primary" disabled={busy}>Guardar preferencias</button></form><p role="status">{message}</p><NotificationPreferences/><section><h2>Llévate tus datos</h2><p>Descarga tu perfil y tus pendientes en formato JSON.</p><a href="/api/account" className="button secondary" download>Exportar mis datos</a></section><section><h2>Eliminar mi cuenta</h2><p>Se eliminarán permanentemente tu perfil, tus sesiones y todos tus pendientes. Escribe ELIMINAR para confirmar.</p><label>Confirmación<input value={confirmation} onChange={e => setConfirmation(e.target.value)} autoComplete="off"/></label><button className="button secondary danger" disabled={busy || confirmation !== 'ELIMINAR'} onClick={() => void update('DELETE', { confirmation })}>Eliminar cuenta y pendientes</button></section></>;
}
