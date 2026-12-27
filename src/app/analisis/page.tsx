import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Clapperboard, SquareKanban, Users } from 'lucide-react';
import KineticWordmark from '@/components/home/KineticWordmark';
import CookieSettingsLink from '@/components/legal/CookieSettingsLink';
import { LEGAL_LINKS } from '@/components/legal/LegalPage';
import AnalisisForm from '@/components/analisis/AnalisisForm';
import MeetingBooked from '@/components/analisis/MeetingBooked';
import Method from '@/components/analisis/Method';
import PreloadFonts from '@/components/analisis/PreloadFonts';
import Results from '@/components/analisis/Results';
import ProcessFilm from '@/components/analisis/ProcessFilm';
import StartLink from '@/components/analisis/StartLink';
import VideoFan from '@/components/analisis/VideoFan';
import { bookingUrl, whatsappLink } from '@/lib/analisis/config';
import { PORTFOLIO } from '@/lib/analisis/portfolio';
import { LEGAL } from '@/lib/legal';
import './analisis.css';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.myofia.com'),
  title: 'Análisis gratuito para tu empresa | Myofia',
  description: 'Anuncios con inteligencia artificial, captación de clientes, CRM y automatización a medida. Cuéntanos qué necesitas y pide tu análisis gratuito.',
  alternates: { canonical: '/analisis' },
};

const BENEFITS = [
  { icon: Clapperboard, text: 'Contenido publicitario con IA.' },
  { icon: Users, text: 'Captación y seguimiento de clientes.' },
  { icon: SquareKanban, text: 'CRM y automatización a medida.' },
];

const FAQ = [
  ['¿El análisis es gratuito?', 'Sí. Revisamos lo que nos cuentas y te proponemos por dónde empezar. Sin tarjeta y sin compromiso.'],
  ['¿Puedo contratar únicamente un servicio?', 'Sí. Marca solo lo que necesitas y prepararemos la propuesta sobre eso.'],
  ['¿Trabajáis con mi CRM actual?', 'Dinos cuál usas y revisamos si se puede conectar. Si no encaja con tu forma de trabajar, podemos montarte uno a medida.'],
  ['¿Cuánto cuesta implementar una solución?', 'Depende de las conexiones, las automatizaciones y los anuncios que necesites. La propuesta detalla el precio del montaje, la cuota mensual si la hay y los costes que van aparte.'],
  ['¿Tengo que invertir en publicidad?', 'Solo si tu propuesta incluye campañas. Esa inversión la pagas tú directamente a la plataforma publicitaria.'],
];

export default function AnalisisPage() {
  return (
    <div className="home-root glass-site az min-h-screen relative">
      <PreloadFonts />
      <div className="scene-light" aria-hidden="true" />

      <header className="az-header">
        <div className="g-wrap flex items-center justify-between gap-4">
          <Link href="/" aria-label={`${LEGAL.brand}, inicio`} className="inline-flex items-center min-h-11"><KineticWordmark name={LEGAL.brand} className="text-[22px]" /></Link>
          <StartLink className="btn-main btn-compact min-h-11!">Análisis gratuito</StartLink>
        </div>
      </header>

      <main id="contenido" className="relative z-[2]">
        <section aria-labelledby="hero-title">
          <div className="g-wrap az-hero">
            <div className="az-hero__intro">
              <MeetingBooked />
              <p className="az-tag">MARKETING · INTELIGENCIA ARTIFICIAL · AUTOMATIZACIÓN</p>
              <h1 id="hero-title" className="g-hero">Más clientes.<br /><span className="text-[var(--lime)]">Menos tareas manuales.</span></h1>
            </div>
            <div className="az-hero__form"><p className="az-hint">Análisis gratuito · 6 preguntas · Sin compromiso</p><AnalisisForm booking={bookingUrl()} whatsapp={whatsappLink()} /></div>
            <div className="az-hero__more">
              <p className="g-soft text-[17px] lg:text-lg max-w-[46ch]">Ayudamos a empresas de alto valor a captar clientes, automatizar su proceso comercial y mejorar sus ventas mediante publicidad e inteligencia artificial.</p>
              <ul className="mt-8 space-y-4">
                {BENEFITS.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3.5"><Icon className="w-5 h-5 shrink-0 text-[var(--lime)]" strokeWidth={1.6} aria-hidden="true" />{text}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <Results />

        <section className="g-section" aria-labelledby="proceso-title">
          <div className="g-wrap az-method-wrap">
            <div className="az-method-head">
              <h2 id="proceso-title" className="g-title">Así hacemos crecer tu negocio.</h2>
              <p className="g-soft mt-4 max-w-[46ch] text-[17px]">Desde el primer anuncio hasta el seguimiento de cada oportunidad comercial.</p>
            </div>
            <Method />
          </div>
        </section>

        <section className="g-section" aria-labelledby="demo-title">
          <div className="g-wrap">
            <h2 id="demo-title" className="g-title text-center">De la idea a la cita, sin perseguir a nadie.</h2>
            <p className="g-soft mt-4 mx-auto max-w-[48ch] text-center text-[17px]">Nosotros preparamos la campaña. Tu sistema atiende a quien llega, también un martes por la noche.</p>
            <ProcessFilm />
          </div>
        </section>

        <section className="g-section az-ads-section" aria-labelledby="anuncios-title">
          <div className="g-wrap text-center">
            <h2 id="anuncios-title" className="g-title">Creatividad que capta la atención.</h2>
            <p className="g-soft mt-4 mx-auto max-w-[46ch] text-[17px]">Descubre algunos de nuestros anuncios creados con inteligencia artificial.</p>
          </div>
          <VideoFan videos={PORTFOLIO} />
        </section>

        <section className="g-section" aria-labelledby="faq-title">
          <div className="g-wrap grid lg:grid-cols-[5fr_7fr] gap-6 lg:gap-12">
            <h2 id="faq-title" className="g-title">Preguntas frecuentes</h2>
            <div className="faq az-faq">
              {FAQ.map(([q, a]) => (
                <details key={q}><summary>{q}<ChevronDown className="w-5 h-5" aria-hidden="true" /></summary><p className="g-soft pb-6 max-w-[62ch]">{a}</p></details>
              ))}
            </div>
          </div>
        </section>

        <section className="az-final" aria-labelledby="final-title">
          <div className="g-wrap">
            <h2 id="final-title" className="g-hero max-w-[16ch] mx-auto">Hablemos de tu próximo proyecto.</h2>
            <StartLink className="btn-main mt-8">Empezar mi análisis gratuito <ArrowRight className="w-4 h-4" aria-hidden="true" /></StartLink>
          </div>
        </section>
      </main>

      <footer className="az-footer">
        <div className="g-wrap flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <p className="flex items-center gap-3"><KineticWordmark name={LEGAL.brand} className="text-lg text-[#ecf2e0]" /><span>© {new Date().getFullYear()}</span></p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5">
            {LEGAL_LINKS.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
            <CookieSettingsLink className="cursor-pointer" />
          </nav>
        </div>
      </footer>
    </div>
  );
}
