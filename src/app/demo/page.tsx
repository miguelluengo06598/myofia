import type { Metadata } from 'next';
import Scene from '@/components/home/Scene';
import PreloadFonts from '@/components/analisis/PreloadFonts';
import DemoApp from '@/components/demo/DemoApp';
import { bookingUrl, whatsappLink } from '@/lib/analisis/config';
import { LEGAL } from '@/lib/legal';
import '../analisis/analisis.css';
import './demo.css';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.myofia.com'),
  title: 'Demo interactiva para tu empresa | Myofia',
  description: 'Prueba con el nombre de tu empresa cómo funcionan juntos el anuncio, el asistente de WhatsApp, la agenda y el CRM. Sin registro.',
  alternates: { canonical: '/demo' },
};

export default function DemoPage() {
  return (
    <div className="home-root glass-site az min-h-screen relative">
      <PreloadFonts />
      <Scene />
      <DemoApp brand={LEGAL.brand} booking={bookingUrl()} whatsapp={whatsappLink()} />
    </div>
  );
}
