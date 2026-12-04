import type { Metadata } from 'next';
import './globals.css';
import './everyday.css';
import './pill-select.css';
import './smart-capture.css';
import './motion.css';
import './capture-review.css';
export const metadata: Metadata = {
  metadataBase: new URL('https://encamotados.com'), title: { default: 'Encamotados — Menos cosas en la cabeza', template: '%s | Encamotados' },
  description: 'Tus pendientes, tus compromisos, tu chamba y tu vida. Porque la vida no se organiza en sprints.',
  openGraph: { title: 'Encamotados', description: 'Menos cosas en la cabeza. Más cosas resueltas.', locale: 'es_MX', type: 'website' },
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-MX" data-scroll-behavior="smooth"><body><a className="skip-link" href="#main">Saltar al contenido</a>{children}</body></html>;
}


