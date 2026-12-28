'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import KineticWordmark from '@/components/home/KineticWordmark';
import type { Attribution } from '@/lib/analisis/attribution';
import type { FunnelEvent } from '@/lib/analisis/funnel';
import { track } from '@/lib/analisis/track';
import { DEMO_LIMITS, defaultsFor, type DemoConfig } from '@/lib/demo/config';
import { PHASES } from '@/lib/demo/report';
import { factsOf, type Facts } from '@/lib/demo/rules';
import Company from './Company';
import { chatKey, demoAttribution, formStep, initialConfig, loadDemo, saveDemo, START, type Demo, type Line } from './state';

// Cada fase se descarga por separado; la siguiente se adelanta mientras se ve la actual
const load = {
  Ad: () => import('./Ad'), Capture: () => import('./Capture'), Chat: () => import('./Chat'), Agenda: () => import('./Agenda'), Crm: () => import('./Crm'), Summary: () => import('./Summary'),
};
const Ad = dynamic(load.Ad);
const Capture = dynamic(load.Capture);
const Chat = dynamic(load.Chat);
const Agenda = dynamic(load.Agenda);
const Crm = dynamic(load.Crm);
const Summary = dynamic(load.Summary);
const NEXT = [load.Ad, load.Capture, load.Chat, load.Agenda, load.Crm, load.Summary];
const LAST = PHASES.length - 1;
const START_CONFIG = defaultsFor('estetica');

/** Ficha guardada, puesta al día con la reserva. */
const factsWith = (d: Demo): Facts => (d.booking ? { ...d.facts!, stage: 3, next: 'Enviar el recordatorio' } : d.facts!.stage === 3 ? { ...d.facts!, stage: 2, next: 'Reservar la cita' } : d.facts!);

export default function DemoApp({ brand, booking, whatsapp }: { brand: string; booking: string | null; whatsapp: string | null }) {
  const [demo, setDemo] = useState<Demo>(START);
  const [draft, setDraft] = useState<DemoConfig | null>(null);
  /** La conversación vive solo en memoria: no se guarda en el navegador */
  const [lines, setLines] = useState<Line[]>([]);
  const [still, setStill] = useState(false);
  const [moved, setMoved] = useState(false);
  /** Cambia al reiniciar, para que ninguna pantalla arrastre lo anterior */
  const [run, setRun] = useState(0);
  /** El formulario no se desmonta al retroceder: lo escrito no se pierde */
  const [formReady, setFormReady] = useState(false);
  const attribution = useRef<Attribution>({});
  const live = useRef(demo);
  live.current = demo;

  const mark = useCallback((e: FunnelEvent) => track(e, attribution.current), []);

  const update = useCallback((patch: Partial<Demo>) => {
    const d = { ...live.current, ...patch };
    live.current = d;
    setDemo(d);
    saveDemo(d);
  }, []);

  /** Cambia de pantalla sin tocar el historial. */
  const land = useCallback((to: number, patch: Partial<Demo> = {}) => {
    const id = PHASES[to].id;
    const seen = live.current.seen.includes(id) ? live.current.seen : [...live.current.seen, id];
    update({ ...patch, phase: to, seen });
    setMoved(true);
    if (to === LAST) setFormReady(true);
    window.scrollTo(0, 0);
    if (id === 'anuncio') mark('demo_ad_view');
    if (id === 'crm') mark('demo_crm_view');
    if (id === 'propuesta' && live.current.config && PHASES.every((p) => seen.includes(p.id))) mark('demo_complete');
  }, [mark, update]);

  const go = useCallback((to: number, patch: Partial<Demo> = {}) => {
    if (to === live.current.phase) return;
    window.history.pushState({ demo: to, ...(to === LAST && { analisis: formStep(), pushed: false }) }, '');
    land(to, patch);
  }, [land]);

  useEffect(() => {
    attribution.current = demoAttribution();
    const d = loadDemo();
    live.current = d;
    setDemo(d);
    // Si ya se estaba escribiendo antes de cargar el código, no se pierde
    const typed = Object.fromEntries((['company', 'service', 'assistant'] as const).map((k) => [k, document.querySelector<HTMLInputElement>(`#dm-${k}`)?.value]).filter(([, v]) => v));
    setDraft({ ...(d.config ?? initialConfig()), ...typed });
    if (d.phase === LAST) setFormReady(true);
    window.history.replaceState({ ...window.history.state, demo: d.phase }, '');
    mark('demo_view');
    if (!d.seen.length) update({ seen: ['empresa'] });
    const onPop = (e: PopStateEvent) => {
      const to = e.state?.demo;
      if (typeof to !== 'number' || to === live.current.phase || !PHASES[to]) return;
      land(live.current.config || to === LAST ? to : 0);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [land, mark, update]);

  useEffect(() => { if (demo.config || demo.phase) void NEXT[demo.phase]?.(); }, [demo.phase, demo.config]);
  // La primera pantalla adelanta la segunda en cuanto el navegador queda libre
  useEffect(() => { const t = setTimeout(() => void load.Ad(), 1500); return () => clearTimeout(t); }, []);

  const create = (config: DemoConfig, example: boolean) => {
    const same = demo.config && JSON.stringify(demo.config) === JSON.stringify(config) && demo.example === example;
    mark('demo_start');
    mark('demo_config_complete');
    setDraft(config);
    // Otra empresa: se vuelve a empezar la historia de Lucía. Los límites de la IA los lleva el servidor
    if (!same) setLines([]);
    go(1, same ? {} : { config, example, leadSent: false, messages: 0, chat: null, booking: null, crm: false, facts: null });
  };

  const restart = () => {
    setLines([]);
    setRun((r) => r + 1);
    const { config, example, chatFor } = live.current;
    setDraft(example ? initialConfig() : config ?? initialConfig());
    update({ ...START, chatFor, seen: ['empresa'], phase: live.current.phase });
    if (live.current.phase !== 0) go(0);
  };

  const c = demo.config;
  const said = lines.filter((l) => l.from === 'lead').map((l) => l.text);
  // Tras recargar no queda conversación: se usa la última ficha guardada
  const facts = c ? (said.length || !demo.facts || !demo.messages ? factsOf(c, said, { contacted: demo.seen.includes('asistente'), booked: !!demo.booking }) : factsWith(demo)) : null;
  const factsJson = JSON.stringify(facts);
  useEffect(() => { if (factsJson !== 'null' && factsJson !== JSON.stringify(live.current.facts)) update({ facts: JSON.parse(factsJson) }); }, [factsJson, update]);

  const { phase } = demo;
  const next = () => {
    if (phase === 3 && demo.messages > 0) mark('demo_chat_complete');
    go(phase + 1);
  };
  const forward: Record<number, { label: string; ready: boolean }> = {
    1: { label: 'Continuar', ready: false },
    2: { label: 'Continuar', ready: demo.leadSent },
    3: { label: 'Continuar con la demostración', ready: demo.messages > 0 },
    4: { label: demo.booking ? 'Ver el CRM' : 'Seguir sin reservar', ready: !!demo.booking },
    5: { label: 'Ver el resumen', ready: true },
  };
  const focus = moved;
  const reachable = (i: number) => i === LAST || i === 0 || (!!c && (demo.seen.includes(PHASES[i].id) || i <= phase));

  return (
    <div className="dm" data-still={still} data-ready={!!draft}>
      <header className="dm-head">
        <div className="g-wrap dm-head__in">
          <Link href="/analisis" className="dm-exit" aria-label="Volver a la web"><ArrowLeft aria-hidden="true" /></Link>
          <Link href="/" className="dm-logo" aria-label={`${brand}, inicio`}><KineticWordmark name={brand} className="text-[20px]" /></Link>
          <p className="dm-tagline">Demo interactiva</p>
          {phase !== LAST && <button type="button" className="btn-glass btn-compact min-h-11! ml-auto" onClick={() => go(LAST)}>Pedir información</button>}
        </div>
        <nav className="g-wrap dm-rail" aria-label="Fases de la demo">
          <ol>
            {PHASES.map((p, i) => (
              <li key={p.id} data-state={i === phase ? 'now' : i < phase ? 'done' : 'next'}>
                <button type="button" disabled={!reachable(i)} aria-label={`${String(i + 1).padStart(2, '0')}. ${p.label}`} aria-current={i === phase ? 'step' : undefined} onClick={() => go(i)}><i aria-hidden="true" /><span><b>{String(i + 1).padStart(2, '0')}.</b> {p.label}</span></button>
              </li>
            ))}
          </ol>
          <p aria-hidden="true">{phase + 1} de {PHASES.length}. {PHASES[phase].label}</p>
        </nav>
      </header>

      <main id="contenido" className="g-wrap dm-main">
        <div key={`${run}-${phase === LAST ? 'fin' : phase}`} className="dm-screen" hidden={phase === LAST}>
          {phase === 0 && <Company key={draft ? 'lista' : 'inicio'} initial={draft ?? START_CONFIG} focus={focus} onCreate={create} />}
          {c && facts && (
            <>
              {phase === 1 && <Ad config={c} focus={focus} still={still} onPress={() => go(2)} />}
              {phase === 2 && <Capture config={c} facts={facts} sent={demo.leadSent} focus={focus} onSend={() => { mark('demo_simulated_lead'); update({ leadSent: true }); }} />}
              {phase === 3 && (
                <Chat
                  config={c} facts={facts} lines={lines} used={demo.messages} chatFor={demo.chatFor} focus={focus}
                  onTurn={(q, r, how, used) => {
                    mark('demo_chat_start');
                    if (used >= DEMO_LIMITS.messages) mark('demo_chat_complete');
                    setLines((l) => [...l, { from: 'lead', text: q }, { from: 'bot', text: r }]);
                    update({ messages: used, chat: how === 'ia' || live.current.chat === 'ia' ? 'ia' : 'guion', ...(how === 'ia' && { chatFor: chatKey(c) }) });
                  }}
                  onRestore={(l, used) => { setLines(l); update({ messages: used, chat: 'ia' }); }}
                />
              )}
              {phase === 4 && <Agenda config={c} facts={facts} booking={demo.booking} focus={focus} onBook={(b) => { mark('demo_booking_simulated'); update({ booking: b }); }} onClear={() => update({ booking: null })} />}
              {phase === 5 && <Crm config={c} facts={facts} booking={demo.booking} lines={lines} messages={demo.messages} focus={focus} onUse={() => { if (!live.current.crm) update({ crm: true }); }} />}
            </>
          )}
        </div>
        {formReady && <div className="dm-screen" hidden={phase !== LAST}><Summary demo={demo} focus={focus && phase === LAST} booking={booking} whatsapp={whatsapp} /></div>}
      </main>

      <footer className="dm-bar" data-short={phase === 0}>
        <div className="g-wrap dm-bar__in">
          {phase > 0 && <button type="button" className="az-round" onClick={() => go(phase - 1)} disabled={phase === LAST && !c} aria-label="Fase anterior"><ArrowLeft aria-hidden="true" /></button>}
          <button type="button" className="az-round" onClick={() => setStill((s) => !s)} aria-label={still ? 'Reanudar animaciones' : 'Pausar animaciones'}>{still ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</button>
          {phase > 0 && <button type="button" className="az-round" onClick={restart} aria-label="Reiniciar la demo"><RotateCcw aria-hidden="true" /></button>}
          {forward[phase] && <button type="button" className={`${forward[phase].ready ? 'btn-main' : 'btn-glass'} dm-next`} onClick={next}>{forward[phase].label} <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" /></button>}
        </div>
      </footer>
    </div>
  );
}
