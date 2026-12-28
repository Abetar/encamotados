'use client';
import Link from 'next/link';
export default function Error({reset}:{reset:()=>void}){return <main id="main" className="access"><h1>Tu espacio sigue aquí.</h1><p>No pudimos abrir Mi mente. Revisa la conexión e inténtalo de nuevo.</p><button className="button primary" onClick={reset}>Volver a intentar</button><Link href="/app">Mis pendientes</Link></main>;}
