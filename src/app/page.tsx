import SiteFooter from '@/components/home/SiteFooter';
import Scene from '@/components/home/Scene';
import type { Metadata } from 'next';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Business name and featured products come from the database and can change
// any time via the dashboard — never prerender this page statically at build time.
export const dynamic = 'force-dynamic';
import SiteNav from '@/components/home/SiteNav';
import Hero from '@/components/home/Hero';
import Problems from '@/components/home/Problems';
import SystemFlow from '@/components/home/SystemFlow';
import Services from '@/components/home/Services';
import VideoExamples from '@/components/home/VideoExamples';
import FreeTrial from '@/components/home/FreeTrial';
import Process from '@/components/home/Process';
import Faq from '@/components/home/Faq';
import ContactForm from '@/components/home/ContactForm';

async function getBranding() {
  const { data } = await supabaseAdmin
    .from('profiles')
    .select('business_name, agency_logo_url')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  return {
    businessName: data?.business_name || 'myofia',
    logoUrl: data?.agency_logo_url || null,
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const { businessName } = await getBranding();
  const title = `${businessName} — Campañas, CRM a medida y bots de WhatsApp`;
  const description = `${businessName} monta tu sistema de captación: campañas en Meta y TikTok con sus anuncios, un CRM a tu gusto y bots de WhatsApp con plantillas que apruebas tú.`;
  return {
    title,
    description,
    openGraph: { title, description, type: 'website', siteName: businessName, locale: 'es_ES' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function HomePage() {
  const { businessName } = await getBranding();

  return (
    <div className="home-root glass-site min-h-screen relative">
      <Scene />
      <SiteNav businessName={businessName} />

      <main id="contenido" className="relative z-[2]">
        <Hero businessName={businessName} />
        <Problems />
        <SystemFlow />
        <Services />
        <Process />
        <VideoExamples />
        <FreeTrial />
        <Faq />

        {/* Contact */}
        <section id="contacto" className="g-section">
          <div className="g-wrap">
            <div className="glass p-6 sm:p-9 lg:p-11 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-8 lg:gap-14">
              <div>
                <h2 className="g-title">Hablemos de tu empresa</h2>
                <p className="g-soft mt-4 max-w-md">Cuéntanos qué necesitas y te respondemos por email en menos de 24 h laborables.</p>
              </div>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter businessName={businessName} />
    </div>
  );
}
