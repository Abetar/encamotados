import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Brand } from '@/components/brand';
import { LoginButton } from '@/components/auth-buttons';
import { configured, getSession } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export default async function Access({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getSession()) redirect('/app');
  const { error } = await searchParams;
  return <main id="main" className="access"><Brand/><section className="access-panel"><span className="eyebrow">VAMOS POR PARTES</span><h1>Haz espacio<br/>en tu cabeza.</h1><p>Entra o crea tu cuenta con Google. Tus pendientes serán privados.</p>{error && <p role="alert" className="alert">No se pudo completar el acceso. Inténtalo de nuevo con la misma cuenta.</p>}{configured ? <LoginButton/> : <div className="setup-message"><strong>Falta conectar los servicios</strong><p>Esta instalación necesita PostgreSQL y las credenciales de Google antes de aceptar cuentas reales. Consulta README.md para configurarlos.</p></div>}<small>El registro se realiza al entrar por primera vez. La recuperación de acceso se gestiona desde tu cuenta de Google.</small><Link href="/privacidad">Información de privacidad</Link></section><Link href="/">Volver al inicio</Link></main>;
}
