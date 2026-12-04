'use client';
export default function ErrorPage({ reset }: { reset: () => void }) { return <main id="main" className="access"><h1>No pudimos cargar tus pendientes.</h1><p>Tus cambios guardados siguen en la base de datos. Revisa la conexión e inténtalo de nuevo.</p><button className="button primary" onClick={reset}>Volver a intentar</button><a href="/">Ir al inicio</a></main>; }
