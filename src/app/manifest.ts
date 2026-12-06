import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return { id: '/', name: 'Encamotados', short_name: 'Encamotados', description: 'Menos cosas en la cabeza. Un pendiente a la vez.', lang: 'es-MX', start_url: '/app', scope: '/', display: 'standalone', background_color: '#f8f8fa', theme_color: '#6b42b5', icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
}
