import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { Preferences } from '@/components/preferences';
import { LogoutButton } from '@/components/auth-buttons';
import { Theme } from '@/components/theme';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Preferencias', robots: { index: false, follow: false } };
export default async function Settings() {
  const session = await getSession();
  if (!session?.user.id) redirect('/acceso');
  const user = await db.user.findUniqueOrThrow({ where: { id: session.user.id }, select: { timezone: true, email: true } });
  return <main id="main" className="settings"><Link href="/app" className="text-button purple">Mis pendientes</Link><Theme/><h1>Tu espacio, a tu manera.</h1><p>{user.email}</p><Preferences timezone={user.timezone}/><section><h2>Tu sesión</h2><LogoutButton/></section></main>;
}
