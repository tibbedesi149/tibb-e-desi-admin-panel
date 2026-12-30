import type { MetadataRoute } from 'next';

// An iPhone only allows alerts for a page that was added to its Home Screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Tibb-e-Desi admin',
    short_name: 'Tibb Admin',
    start_url: '/',
    display: 'standalone',
    background_color: '#0c2620',
    theme_color: '#0c2620',
    icons: [{ src: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  };
}
