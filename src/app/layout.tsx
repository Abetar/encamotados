import type { Metadata, Viewport } from 'next';
import { PwaControls } from '@/components/pwa-controls';
import './core.css';
export const viewport: Viewport = { themeColor: '#6b42b5', width: 'device-width', initialScale: 1, interactiveWidget: 'resizes-content' };
import './globals.css';
import './everyday.css';
import './pill-select.css';
import './smart-capture.css';
import './motion.css';
import './capture-review.css';
import './capture-surface.css';
import './polish.css';
import './personalization.css';
import './task-editor.css';
import './instalar/install.css';
export const metadata: Metadata = {
  icons: { apple: [{ url: '/apple-touch-icon.png?v=brand-1', sizes: '180x180', type: 'image/png' }] },
  appleWebApp: { capable: true, title: 'Encamotados', statusBarStyle: 'default' },
  metadataBase: new URL('https://encamotados.com'), title: { default: 'Encamotados — Menos cosas en la cabeza', template: '%s | Encamotados' },
  description: 'Tus pendientes, tus compromisos, tu chamba y tu vida. Porque la vida no se organiza en sprints.',
  openGraph: { title: 'Encamotados', description: 'Menos cosas en la cabeza. Más cosas resueltas.', locale: 'es_MX', type: 'website' },
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-MX" data-scroll-behavior="smooth"><body><a className="skip-link" href="#main">Saltar al contenido</a>{children}<PwaControls/></body></html>;
}
