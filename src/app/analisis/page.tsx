import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Clapperboard, SquareKanban, Users } from 'lucide-react';
import KineticWordmark from '@/components/home/KineticWordmark';
import CookieSettingsLink from '@/components/legal/CookieSettingsLink';
import { LEGAL_LINKS } from '@/components/legal/LegalPage';
import AdsGallery from '@/components/analisis/AdsGallery';
import AnalisisForm from '@/components/analisis/AnalisisForm';
import MeetingBooked from '@/components/analisis/MeetingBooked';
import PreloadFonts from '@/components/analisis/PreloadFonts';
import StartLink from '@/components/analisis/StartLink';
import { bookingUrl, whatsappLink } from '@/lib/analisis/config';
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

const STEPS = [
  ['Analizamos tu empresa.', 'Partimos de tus respuestas y hablamos contigo para entender cómo trabajas.'],
  ['Diseñamos e implantamos tu solución.', 'Apruebas la propuesta, los anuncios y los mensajes antes de que nada se active.'],
  ['Medimos y optimizamos los resultados.', 'Revisamos qué funciona y ajustamos campañas y automatizaciones.'],
];

const FAQ = [
  ['¿El análisis es gratuito?', 'Sí. Revisamos lo que nos cuentas y te proponemos por dónde empezar. Sin tarjeta y sin compromiso.'],
  ['¿Puedo contratar únicamente un servicio?', 'Sí. Marca solo lo que necesitas y prepararemos la propuesta sobre eso.'],
  ['¿Trabajáis con mi CRM actual?', 'Dinos cuál usas y revisamos si se puede conectar. Si no encaja con tu forma de trabajar, podemos montarte uno a medida.'],
  ['¿Cuánto cuesta implementar una solución?', 'Depende de las conexiones, las automatizaciones y los anuncios que necesites. La propuesta detalla el precio del montaje, la cuota mensual si la hay y los costes que van aparte.'],
  ['¿Tengo que invertir en publicidad?', 'Solo si tu propuesta incluye campañas. Esa inversión la pagas tú directamente a la plataforma publicitaria.'],
];

const CHAT = [
  ['bot', 'Hola, soy el asistente automático. ¿Qué tratamiento te interesa?'],
  ['lead', 'Limpieza facial, ¿cuándo tenéis hueco?'],
  ['bot', 'El jueves a las 10:00 o a las 17:30. ¿Cuál prefieres?'],
];

const STAGES = ['Nuevo', 'Respondido', 'Cita', 'Cliente'];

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
            <div className="az-hero__form"><AnalisisForm booking={bookingUrl()} whatsapp={whatsappLink()} /></div>
            <div className="az-hero__more">
              <p className="g-soft text-[17px] lg:text-lg max-w-[46ch]">Creamos anuncios con inteligencia artificial, captamos clientes y automatizamos tu proceso comercial con una solución diseñada para tu empresa.</p>
              <ul className="mt-8 space-y-4">
                {BENEFITS.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3.5"><Icon className="w-5 h-5 shrink-0 text-[var(--lime)]" strokeWidth={1.6} aria-hidden="true" />{text}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="g-section" aria-labelledby="servicios-title">
          <div className="g-wrap">
            <h2 id="servicios-title" className="g-title max-w-[18ch]">Qué podemos hacer por tu empresa</h2>
            <ol className="mt-10 md:mt-14">
              <li className="az-row">
                <span className="az-num" aria-hidden="true">01</span>
                <div><h3>Contenido y publicidad con IA</h3><p>Vídeos y anuncios verticales pensados para tu campaña. Tú apruebas el guion y la pieza final.</p></div>
                <div className="az-demo az-demo--ad">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/media/clinica.webp" alt="" width={540} height={960} loading="lazy" decoding="async" />
                  <div><p className="text-sm text-[var(--soft)]">Anuncio de ejemplo</p><p className="mt-1.5 text-lg font-semibold leading-snug">Reserva tu primera limpieza facial</p><span className="az-pill">Escribir por WhatsApp</span></div>
                </div>
              </li>
              <li className="az-row">
                <span className="az-num" aria-hidden="true">02</span>
                <div><h3>Captación de clientes</h3><p>Quien se interesa recibe respuesta y seguimiento. Cuando hace falta una persona, avisamos a tu equipo.</p></div>
                <ul className="az-demo space-y-2.5" aria-label="Conversación de ejemplo">
                  {CHAT.map(([from, text]) => (
                    <li key={text} className={`az-msg ${from === 'lead' ? 'az-msg--lead' : ''}`}><span className="sr-only">{from === 'bot' ? 'Asistente: ' : 'Cliente: '}</span>{text}</li>
                  ))}
                </ul>
              </li>
              <li className="az-row">
                <span className="az-num" aria-hidden="true">03</span>
                <div><h3>CRM y automatización</h3><p>Contactos, conversaciones y próximos pasos en un solo sitio, con las fases de tu negocio.</p></div>
                <div className="az-demo">
                  <p className="font-semibold">Laura <span className="font-normal text-[var(--soft)]">· contacto de ejemplo</span></p>
                  <p className="mt-0.5 text-sm text-[var(--soft)]">Limpieza facial, jueves a las 17:30</p>
                  <ol className="az-stages" aria-label="Fases del contacto">{STAGES.map((s, i) => <li key={s} data-done={i <= 2} aria-current={i === 2 ? 'step' : undefined}>{s}</li>)}</ol>
                  <p className="mt-4 text-sm text-[var(--soft)]">Siguiente paso: recordatorio el miércoles</p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        <section className="g-section" aria-labelledby="anuncios-title">
          <div className="g-wrap">
            <h2 id="anuncios-title" className="g-title">Nuestros anuncios</h2>
            <p className="g-soft mt-3 max-w-[52ch]">Piezas creadas con inteligencia artificial. Activa el sonido para oírlas.</p>
          </div>
          <div className="g-wrap mt-8 md:mt-10"><AdsGallery /></div>
        </section>

        <section className="g-section" aria-labelledby="proceso-title">
          <div className="g-wrap">
            <h2 id="proceso-title" className="g-title">Cómo trabajamos</h2>
            <ol className="az-steps">
              {STEPS.map(([title, text], i) => (
                <li key={title}><span className="az-num" aria-hidden="true">{i + 1}</span><h3>{title}</h3><p>{text}</p></li>
              ))}
            </ol>
          </div>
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
