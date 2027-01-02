import type { Metadata, Viewport } from 'next';
import './globals.css';
import './studio.css';
import './glass.css';
import './portal.css';
import { AuthProvider } from '@/components/AuthContext';
import { Suspense } from 'react';
import CookieConsent from '@/components/CookieConsent';
import MetaPixel from '@/components/MetaPixel';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import WebAnalytics from '@/components/WebAnalytics';
import StudioChrome from '@/components/studio/StudioChrome';

export const metadata: Metadata = {
  title: 'Myofia — Campañas, CRM a medida y bots de WhatsApp',
  description: 'Sistemas de captación para empresas: campañas en Meta y TikTok, CRM a medida y bots de WhatsApp.',
  icons: {
    icon: [
      { url: '/favicon.ico?v=2', sizes: 'any' },
      { url: '/favicon.svg?v=2', type: 'image/svg+xml' },
      { url: '/favicon-16x16.png?v=2', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png?v=2', sizes: '32x32', type: 'image/png' },
    ],
    shortcut: '/favicon.ico?v=2',
    apple: [
      { url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang='es' suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{__html: `
          html, body {
            background-color: light-dark(#ffffff, #0a0a0a);
            color-scheme: light dark;
            margin: 0;
            padding: 0;
          }
        `}} />
      </head>
      <body className='antialiased'>
        <a href="#contenido" className="skip-link">Saltar al contenido</a>
        <AuthProvider>
          <Suspense fallback={null}>
            {children}
          </Suspense>
        </AuthProvider>
        <CookieConsent />
        <MetaPixel />
        <GoogleAnalytics />
        <WebAnalytics />
        <StudioChrome />
      </body>
    </html>
  );
}
