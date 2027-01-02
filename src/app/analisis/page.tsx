import type { Metadata } from 'next';
import Scene from '@/components/home/Scene';
import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import KineticWordmark from '@/components/home/KineticWordmark';
import CookieSettingsLink from '@/components/legal/CookieSettingsLink';
import { LEGAL_LINKS } from '@/components/legal/LegalPage';
import AnalisisForm from '@/components/analisis/AnalisisForm';
import MeetingBooked from '@/components/analisis/MeetingBooked';
import HeroBooking from '@/components/analisis/HeroBooking';
import HeroStory from '@/components/analisis/HeroStory';
import Method from '@/components/analisis/Method';
import Offer from '@/components/analisis/Offer';
import PlanStage from '@/components/analisis/PlanStage';
import PreloadFonts from '@/components/analisis/PreloadFonts';
import Results from '@/components/analisis/Results';
import ProcessFilm from '@/components/analisis/ProcessFilm';
import StartLink from '@/components/analisis/StartLink';
import Versus from '@/components/analisis/Versus';
import VideoFan from '@/components/analisis/VideoFan';
import { CALL } from '@/lib/analisis/calls';
import { bookingUrl, whatsappLink } from '@/lib/analisis/config';
import { PORTFOLIO } from '@/lib/analisis/portfolio';
import { LEGAL } from '@/lib/legal';
import './analisis.css';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.myofia.com'),
  title: 'Consigue clientes con un solo equipo. Reserva tu llamada | Myofia',
  description: 'Estrategia, vídeos con inteligencia artificial, campañas en Meta y TikTok, asistente de WhatsApp y CRM a medida. Reserva una llamada gratuita.',
  alternates: { canonical: '/analisis' },
};

const FAQ = [
  ['¿La llamada me compromete a algo?', 'No. Es gratuita. Si después de hablar no lo ves claro o no somos lo que necesitas, no pasa nada.'],
  ['¿Cuánto cuesta trabajar con vosotros?', 'Depende de las conexiones, las automatizaciones y los anuncios que necesites. La propuesta detalla el precio del montaje, la cuota mensual si la hay y los costes que van aparte.'],
  ['¿Tengo que invertir en publicidad?', 'Solo si tu propuesta incluye campañas. Esa inversión la pagas tú directamente a la plataforma publicitaria.'],
  ['¿Me garantizáis un número de clientes?', 'No, y desconfía de quien lo haga: depende de tu oferta, tu zona y tu precio. Lo que sí hacemos es medir cada campaña, enseñarte los datos y cambiar lo que no funciona.'],
  ['¿Tengo que salir yo en los vídeos?', 'No. Los creamos con inteligencia artificial a partir de los guiones que preparamos para tu negocio.'],
  ['¿El asistente puede enviar algo que yo no haya visto?', 'Las plantillas no se activan sin tu aprobación y, además, las valida WhatsApp. Cuando hace falta una persona, avisa a tu equipo.'],
  ['¿Puedo contratar únicamente un servicio?', 'Sí. Marca solo lo que necesitas y prepararemos la propuesta sobre eso.'],
  ['¿Trabajáis con mi CRM actual?', 'Dinos cuál usas y revisamos si se puede conectar. Si no encaja con tu forma de trabajar, podemos montarte uno a medida.'],
  ['¿Lo lleváis vosotros o me lo quedo yo?', 'Como prefieras. Te lo entregamos montado, con formación para tu equipo, o lo llevamos y mejoramos cada mes.'],
];

const CALL_STEPS = [
  ['Nos cuentas tu negocio', 'Qué vendes, a quién y cómo te llegan hoy los clientes.'],
  ['Te decimos qué haríamos nosotros', 'Por dónde empezar, qué piezas necesitas y cuáles no.'],
  ['Si te encaja, te enviamos la propuesta', 'Por escrito, con el plan, los plazos y el precio de cada parte.'],
];

export default function AnalisisPage() {
  return (
    <div className="home-root glass-site az min-h-screen relative">
      <PreloadFonts />
      <Scene />

      <header className="az-header">
        <div className="g-wrap flex items-center justify-between gap-4">
          <Link href="/" aria-label={`${LEGAL.brand}, inicio`} className="inline-flex items-center min-h-11"><KineticWordmark name={LEGAL.brand} className="text-[22px]" /></Link>
          <StartLink className="btn-main btn-compact min-h-11!">Reservar llamada</StartLink>
        </div>
      </header>

      <main id="contenido" className="relative z-[2]">
        <section aria-labelledby="hero-title">
          <div className="g-wrap az-hero">
            <MeetingBooked />
            <div className="az-hero__text">
              <h1 id="hero-title" className="g-hero az-hero__title"><span>Tu próximo cliente</span> <span>está viendo anuncios.</span> <span><span className="g-mark">Que vea el tuyo.</span></span></h1>
              <p className="az-hero__lead">Pensamos tu estrategia, creamos los vídeos, llevamos las campañas y montamos el WhatsApp y el CRM que convierten ese interés en una cita.</p>
            </div>
            <HeroStory />
            <HeroBooking />
          </div>
        </section>

        <section className="g-section" aria-labelledby="equipo-title">
          <div className="g-wrap">
            <h2 id="equipo-title" className="g-title max-w-[18ch]">Un solo equipo en lugar de cuatro proveedores.</h2>
            <p className="g-soft mt-4 max-w-[52ch] text-[17px]">Un anuncio bueno no sirve si nadie contesta, y un CRM vacío tampoco. Lo montamos todo junto para que cada contacto siga su camino.</p>
            <Versus />
          </div>
        </section>

        <section className="g-section" aria-labelledby="servicios-title">
          <div className="g-wrap">
            <h2 id="servicios-title" className="g-title">Qué hacemos por ti</h2>
            <p className="g-soft mt-4 max-w-[52ch] text-[17px]">Cinco piezas conectadas. Puedes contratarlas todas o solo la que te falta.</p>
            <Offer />
            <StartLink className="btn-main mt-10">Reservar mi llamada <ArrowRight className="w-4 h-4" aria-hidden="true" /></StartLink>
          </div>
        </section>

        <section className="g-section" aria-labelledby="plan-title">
          <div className="g-wrap">
            <h2 id="plan-title" className="g-title">Cada negocio, su plan.</h2>
            <p className="g-soft mt-4 max-w-[52ch] text-[17px]">Una clínica y un restaurante no consiguen clientes de la misma forma. Mira cómo cambia.</p>
            <PlanStage />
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
            <h2 id="anuncios-title" className="g-title">Creatividades que ya funcionan en el mercado.</h2>
            <p className="g-soft mt-4 mx-auto max-w-[46ch] text-[17px]">Descubre algunos de nuestros anuncios creados con inteligencia artificial.</p>
          </div>
          <VideoFan videos={PORTFOLIO} />
        </section>

        <Results />

        <section className="g-section" aria-labelledby="proceso-title">
          <div className="g-wrap az-method-wrap">
            <div className="az-method-head">
              <h2 id="proceso-title" className="g-title">Así trabajamos contigo.</h2>
              <p className="g-soft mt-4 max-w-[46ch] text-[17px]">Desde la primera conversación hasta el seguimiento de cada oportunidad comercial.</p>
            </div>
            <Method />
          </div>
        </section>

        <section className="g-section" aria-labelledby="faq-title">
          <div className="g-wrap grid lg:grid-cols-[5fr_7fr] gap-6 lg:gap-12">
            <h2 id="faq-title" className="g-title">Lo que suelen preguntarnos</h2>
            <div className="faq az-faq">
              {FAQ.map(([q, a]) => (
                <details key={q}><summary>{q}<ChevronDown className="w-5 h-5" aria-hidden="true" /></summary><p className="g-soft pb-6 max-w-[62ch]">{a}</p></details>
              ))}
            </div>
          </div>
        </section>

        <section className="az-ask" aria-labelledby="ask-title">
          <div className="g-wrap az-ask__grid">
            <div>
              <h2 id="ask-title" className="g-hero az-ask__title">Hablemos de tu negocio.</h2>
              <p className="g-soft mt-4 max-w-[38ch] text-[17px]">{CALL.minutes} minutos, gratis y sin compromiso. Esto es lo que pasa en la llamada:</p>
              <ol className="az-agenda">
                {CALL_STEPS.map(([t, d], i) => <li key={t}><span className="az-num" aria-hidden="true">{i + 1}</span><div><h3>{t}</h3><p>{d}</p></div></li>)}
              </ol>
            </div>
            <AnalisisForm calls booking={bookingUrl()} whatsapp={whatsappLink()} />
          </div>
        </section>
      </main>

      <footer className="az-footer">
        <div className="g-wrap flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <p className="flex items-center gap-3"><KineticWordmark name={LEGAL.brand} className="text-lg text-[var(--text)]" /><span>© {new Date().getFullYear()}</span></p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5">
            {LEGAL_LINKS.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
            <CookieSettingsLink className="cursor-pointer" />
          </nav>
        </div>
      </footer>
    </div>
  );
}
