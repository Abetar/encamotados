'use client';
import { signIn, signOut } from 'next-auth/react';
import { revokeLocalPush } from '@/lib/push-client';
export function LoginButton() { return <button className="button primary full" onClick={() => void signIn('google', { callbackUrl: '/app' })}>Continuar con Google</button>; }
export function LogoutButton() { return <button className="text-button" onClick={async () => { await revokeLocalPush().catch(() => {}); await signOut({ callbackUrl: '/' }); }}>Cerrar sesión</button>; }
