import { Brand } from '@/components/brand';
import { ArrowLeft } from 'lucide-react';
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
  return <div className="preferences-page"><header className="everyday-header"><Brand/><Theme/></header><main id="main" className="settings"><Link href="/app" className="settings-back"><ArrowLeft size={17}/>Mis pendientes</Link><div className="settings-intro"><p className="settings-eyebrow">A TU MANERA</p><h1>Un espacio que va contigo<span>.</span></h1><p>{user.email}</p></div><Preferences timezone={user.timezone} ownerId={session.user.id}/><p className="settings-install-help"><Link href="/instalar" className="text-button purple">Cómo instalar Encamotados en mi celular →</Link></p><section className="settings-session"><span>Hasta aquí por ahora</span><LogoutButton/></section></main></div>;
}
