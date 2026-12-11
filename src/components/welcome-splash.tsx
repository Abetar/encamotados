'use client';
import { useEffect, useState } from 'react';

export function CamoteLoader({ name }: { name?: string }) {
  return <div className="camote-loading" role="status"><div className="camote-orbit" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none"><path d="M20 68C8 49 37 13 62 20c25 6 30 24 14 43C59 84 33 89 20 68Z" fill="currentColor"/><path d="m62 21 11-9m-49 59-9 13" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/><path d="m32 42 5-4m19-8 5 1M30 62l4 3m28-7 5-5" stroke="var(--bg)" strokeWidth="3" strokeLinecap="round"/><path d="M44 50v3m13-8v3m-11 9q7 5 11-3" stroke="var(--bg)" strokeWidth="3" strokeLinecap="round"/></svg><span className="camote-spark">✦</span></div><p className="welcome-eyebrow">{name ? `Hola, ${name}` : 'Poquito a poquito'}</p><h2>Todo fuera de tu cabeza<span>.</span></h2><p>Un pendiente a la vez.</p></div>;
}
export function WelcomeSplash({ name }: { name: string }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => { const timer = window.setTimeout(() => setVisible(false), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900); return () => window.clearTimeout(timer); }, []);
  return visible ? <div className="welcome-splash"><CamoteLoader name={name}/></div> : null;
}
