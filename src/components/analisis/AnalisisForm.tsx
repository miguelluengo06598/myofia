'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, BriefcaseBusiness, CalendarCheck, CalendarClock, CalendarPlus, CalendarRange, Check, ChevronDown, Clapperboard, Compass, Ellipsis,
  Facebook, GraduationCap, HardHat, HeartPulse, House, LayoutGrid, Layers, Loader2, MessageCircle, MessagesSquare, PhoneCall, Search, ShoppingBag,
  Sparkles, SquareKanban, Table2, Target, TrendingUp, UtensilsCrossed, Workflow, Zap, type LucideIcon,
} from 'lucide-react';
import {
  ADS, asksAboutAds, BUDGETS, EMPTY_ANSWERS, firstPendingStep, isStepDone, MANAGEMENT, normalizeAnswers, SECTOR_OTHER_MAX, SECTORS, SERVICES, TIMINGS,
  TOTAL_STEPS, type Answers, type Option, type SectorId,
} from '@/lib/analisis/questions';
import type { Recommendation } from '@/lib/analisis/recommendations';
import { COUNTRIES, EMPTY_CONTACT, validateContact, type Contact, type ContactErrors } from '@/lib/analisis/contactFields';
import { readAttribution, type Attribution } from '@/lib/analisis/attribution';
import { metaConversion, track } from '@/lib/analisis/track';
import type { FunnelEvent } from '@/lib/analisis/funnel';
import type { DemoReport } from '@/lib/demo/report';
import { callIcs, callLabel, parseCall, type Call } from '@/lib/analisis/calls';
import CallPicker from './CallPicker';
import { chooseCall, refreshTaken, useCall } from './callStore';
import { FORM_ID, goToForm, inView } from './goToForm';
import { onPrefill } from './shared';

const STORE = 'analisis';
const PICK_MS = 300;
const LAST = TOTAL_STEPS - 1;

const ICONS: Record<string, Record<string, LucideIcon>> = {
  sector: { salud: HeartPulse, inmobiliaria: House, reformas: HardHat, formacion: GraduationCap, ecommerce: ShoppingBag, restauracion: UtensilsCrossed, servicios: BriefcaseBusiness, otro: Ellipsis },
  services: { clientes: Target, videos: Clapperboard, campanas: TrendingUp, whatsapp: MessageCircle, telefono: PhoneCall, crm: SquareKanban, tareas: Workflow, asesoria: Compass },
  management: { whatsapp: MessagesSquare, excel: Table2, crm: SquareKanban, varias: Layers, ninguno: Sparkles, otro: Ellipsis },
  ads: { meta: Facebook, google: Search, varias: LayoutGrid, antes: CalendarClock, no: Sparkles },
  timing: { ya: Zap, mes: CalendarCheck, trimestre: CalendarRange, explorando: Compass },
};

type PhoneCheck = (phone: string, country: string) => string | null;

const uuid = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));

function Choice({ option, icon: Icon, selected, onPick }: { option: Option; icon?: LucideIcon; selected: boolean; onPick: () => void }) {
  return (
    <button type="button" className="az-opt" aria-pressed={selected} onClick={onPick}>
      {Icon && <Icon className="az-opt__icon" strokeWidth={1.6} aria-hidden="true" />}
      <span className="az-opt__label">{option.label}</span>
      <span className="az-opt__check" aria-hidden="true"><Check strokeWidth={3} /></span>
    </button>
  );
}

/** Las flechas recorren las opciones; Intro o espacio eligen. */
function moveWithArrows(e: React.KeyboardEvent<HTMLDivElement>) {
  const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (!dir) return;
  const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')];
  const i = items.indexOf(document.activeElement as HTMLButtonElement);
  if (i < 0) return;
  e.preventDefault();
  items[(i + dir + items.length) % items.length].focus();
}

/** Cómo se usa al final de /demo: empresa ya escrita, qué se ha probado y sus propios textos. */
export interface FormDemo {
  /** Empresa que configuró en la demo. null si usó la de ejemplo: entonces se pregunta todo. */
  own: { company: string; sector: SectorId; sectorLabel: string } | null;
  report: () => DemoReport;
  submitLabel: string;
}

/** En /demo se miden otros eventos, para que el embudo de /analisis siga contando solo sus visitas. */
const DEMO_EVENT: Partial<Record<FunnelEvent, FunnelEvent>> = { form_start: 'demo_form_start', form_submit: 'demo_form_submit', whatsapp_click: 'whatsapp_click', meeting_click: 'meeting_click' };

/** `calls`: antes de las preguntas se elige día y hora para una llamada (landing /analisis). */
export default function AnalisisForm({ booking, whatsapp, demo, calls = false }: { booking: string | null; whatsapp: string | null; demo?: FormDemo; calls?: boolean }) {
  const calm = useReducedMotion();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS);
  const [contact, setContact] = useState<Contact>(EMPTY_CONTACT);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState('');
  const [done, setDone] = useState<{ name: string; recommendations: Recommendation[]; call: Call | null } | null>(null);
  const { choice } = useCall();
  const [changing, setChanging] = useState(false);
  const choosing = calls && !done && (choice === null || changing);
  /** El paso ya estaba contestado al entrar: se ofrece «Continuar» para no obligar a volver a elegir */
  const [revisiting, setRevisiting] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = useRef(false);
  const submissionId = useRef('');
  const startedAt = useRef(0);
  const attribution = useRef<Attribution>({});
  const phoneCheck = useRef<PhoneCheck | null>(null);
  const trap = useRef<HTMLInputElement>(null);
  const own = demo?.own ?? null;
  const ownKey = own ? `${own.company}|${own.sector}` : '';
  /** Empresa de la demo ya confirmada o descartada: no se vuelve a preguntar */
  const [settled, setSettled] = useState<{ key: string; mine: boolean }>({ key: '', mine: false });
  const settledRef = useRef(settled);
  const settle = (mine: boolean) => { settledRef.current = { key: ownKey, mine }; setSettled(settledRef.current); };
  const asking = !!own && settled.key !== ownKey && !done;
  const inDemo = !!demo;
  const measure = useCallback((event: FunnelEvent, n?: number) => {
    const e = inDemo ? DEMO_EVENT[event] : event;
    if (e) track(e, attribution.current, n);
  }, [inDemo]);
  const live = useRef({ answers, step, done: false });
  live.current = { answers, step, done: !!done };

  const save = useCallback((a: Answers, s: number) => {
    // Solo respuestas no personales, y solo mientras dure la pestaña
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ answers: a, step: s, id: submissionId.current, startedAt: startedAt.current, attribution: attribution.current, ...(settledRef.current.key && { settled: settledRef.current }) }));
    } catch { /* sin almacenamiento: sigue funcionando en memoria */ }
  }, []);

  const show = useCallback((next: number, a: Answers) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setDir(next >= live.current.step ? 1 : -1);
    setRevisiting(isStepDone(next, a));
    setFailure('');
    setStep(next);
    save(a, next);
    measure('form_step_view', next + 1);
  }, [save, measure]);

  // Al llegar: recupera lo contestado en esta pestaña y prepara el botón «Atrás» del navegador
  useEffect(() => {
    let stored: { answers?: unknown; step?: number; id?: string; startedAt?: number; attribution?: Attribution; settled?: { key?: unknown; mine?: unknown } } = {};
    try { stored = JSON.parse(sessionStorage.getItem(STORE) || '{}') ?? {}; } catch { /* nada guardado */ }
    const now = readAttribution(window.location.href, document.referrer.startsWith(window.location.origin) ? '' : document.referrer);
    attribution.current = now.utm_source || now.utm_campaign || !stored.attribution ? now : stored.attribution;
    submissionId.current = stored.id || uuid();
    if (typeof stored.settled?.key === 'string') {
      settledRef.current = { key: stored.settled.key, mine: stored.settled.mine === true };
      setSettled(settledRef.current);
      if (settledRef.current.mine) setContact((c) => ({ ...c, company: settledRef.current.key.split('|')[0] }));
    }
    startedAt.current = stored.startedAt || 0;
    const a = normalizeAnswers(stored.answers);
    const at = Math.min(Math.max(0, Number(stored.step) || 0), firstPendingStep(a));
    setAnswers(a);
    setStep(at);
    setRevisiting(isStepDone(at, a));
    if (window.history.state?.analisis !== at) window.history.replaceState({ ...window.history.state, analisis: at, pushed: false }, '');

    measure('landing_view');
    measure('form_step_view', at + 1);

    const onPop = (e: PopStateEvent) => {
      const target = e.state?.analisis;
      if (typeof target !== 'number' || live.current.done || busy.current) return;
      const next = Math.min(target, firstPendingStep(live.current.answers));
      if (next < live.current.step) measure('form_back', live.current.step + 1);
      if (next !== live.current.step) show(next, live.current.answers);
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [show, measure]);

  // La demostración del proceso puede marcar servicios al pedir el análisis
  useEffect(() => onPrefill((services) => {
    if (live.current.done || busy.current) return;
    const current = live.current.answers;
    const a = normalizeAnswers({ ...current, services: [...current.services, ...services] });
    if (!startedAt.current) startedAt.current = Date.now();
    measure('form_start');
    setAnswers(a);
    // Añadir un servicio puede dejar pendiente un paso ya pasado (la pregunta 3 cambia)
    const at = Math.min(live.current.step, firstPendingStep(a));
    if (at !== live.current.step) {
      window.history.pushState({ ...window.history.state, analisis: at, pushed: true }, '');
      show(at, a);
    } else { setRevisiting(isStepDone(at, a)); save(a, at); }
  }), [show, save, measure]);

  // La validación internacional pesa: se trae cuando ya se está cerca del último paso
  useEffect(() => {
    if (step >= 2 && !phoneCheck.current) import('@/lib/analisis/phone').then((m) => { phoneCheck.current = m.toE164; }).catch(() => {});
  }, [step]);

  // Altura animada: el marco sigue al contenido sin saltos
  useEffect(() => {
    const el = bodyRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Al montarse la pantalla nueva: foco en su título y, si quedó fuera de la vista, se sube hasta él. */
  const arrive = useCallback((el: HTMLHeadingElement | null) => {
    const first = titleRef.current === null;
    if (!el) return;
    titleRef.current = el;
    if (first) return;
    el.focus({ preventScroll: true });
    if (rootRef.current && !inView(rootRef.current)) goToForm(false);
  }, []);

  const start = () => {
    if (!startedAt.current) startedAt.current = Date.now();
    measure('form_start');
  };

  /** Es su empresa: se dan por contestados el sector y el nombre, y se sigue por lo primero que falte. */
  const confirmOwn = () => {
    if (!own) return;
    start();
    const a = normalizeAnswers({ ...answers, sector: own.sector, sectorOther: answers.sectorOther });
    setAnswers(a);
    setContact((c) => ({ ...c, company: own.company }));
    settle(true);
    window.history.replaceState({ ...window.history.state, analisis: firstPendingStep(a), pushed: false }, '');
    show(firstPendingStep(a), a);
  };
  const rejectOwn = () => {
    start();
    const a = { ...answers, sector: null, sectorOther: '' };
    setAnswers(a);
    settle(false);
    window.history.replaceState({ ...window.history.state, analisis: 0, pushed: false }, '');
    show(0, a);
  };

  const advance = (a: Answers) => {
    const from = live.current.step;
    if (from >= LAST || !isStepDone(from, a)) return;
    measure('form_step_complete', from + 1);
    const next = from + 1;
    window.history.pushState({ ...window.history.state, analisis: next, pushed: true }, '');
    show(next, a);
  };

  const back = () => {
    if (window.history.state?.pushed) return window.history.back();
    const next = Math.max(0, step - 1);
    measure('form_back', step + 1);
    window.history.replaceState({ ...window.history.state, analisis: next, pushed: false }, '');
    show(next, answers);
  };

  const update = (patch: Partial<Answers>, autoAdvance = false) => {
    start();
    const a = { ...answers, ...patch };
    setAnswers(a);
    save(a, step);
    if (timer.current) clearTimeout(timer.current);
    timer.current = autoAdvance ? setTimeout(() => advance(a), calm ? 150 : PICK_MS) : null;
  };

  const phoneOk = (phone: string, country: string) => (phoneCheck.current ? phoneCheck.current(phone, country) !== null : phone.replace(/\D/g, '').length >= 7);

  const setField = <K extends keyof Contact>(key: K, value: Contact[K]) => {
    const c = { ...contact, [key]: value };
    setContact(c);
    setFailure('');
    // Un campo marcado se corrige en cuanto queda bien, sin esperar al envío
    const field = (key === 'country' ? 'phone' : key) as keyof ContactErrors;
    if (errors[field]) setErrors({ ...errors, [field]: validateContact(c, phoneOk)[field] });
  };

  const checkField = (field: keyof ContactErrors) => {
    if (!contact[field].trim()) return; // los vacíos se avisan al enviar
    setErrors((prev) => ({ ...prev, [field]: validateContact(contact, phoneOk)[field] }));
  };

  const showErrors = (found: ContactErrors) => {
    setErrors(found);
    const first = (['name', 'company', 'phone', 'email', 'website'] as const).find((k) => found[k]);
    if (first) document.getElementById(`az-${first}`)?.focus();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy.current) return;
    const found = validateContact(contact, phoneOk);
    if (Object.keys(found).length) return showErrors(found);

    busy.current = true;
    setSending(true);
    setFailure('');
    measure('form_submit');
    const abort = new AbortController();
    const limit = setTimeout(() => abort.abort(), 20_000);
    try {
      const res = await fetch('/api/public/analisis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abort.signal,
        body: JSON.stringify({
          submissionId: submissionId.current,
          answers: normalizeAnswers(answers),
          contact,
          attribution: attribution.current,
          seconds: startedAt.current ? Math.round((Date.now() - startedAt.current) / 1000) : 0,
          extra: trap.current?.value || '',
          ...(demo && { demo: demo.report() }),
          ...(calls && { call: parseCall(choice) }),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        if (data?.errors) showErrors(data.errors);
        if (data?.slot) { chooseCall(null); void refreshTaken(); }
        setFailure(data?.error || 'No hemos podido enviarlo. Tus respuestas siguen aquí: inténtalo de nuevo.');
        return;
      }
      try { sessionStorage.removeItem(STORE); } catch { /* ignore */ }
      if (data.recommendations.length) metaConversion('Lead', submissionId.current, inDemo ? 'demo' : 'analisis');
      setDone({ name: contact.name.trim().split(/\s+/)[0], recommendations: data.recommendations, call: parseCall(data.call) });
      if (calls) chooseCall(null);
    } catch {
      setFailure(navigator.onLine === false
        ? 'Parece que no tienes conexión. Tus respuestas siguen aquí: vuelve a enviarlo cuando la recuperes.'
        : 'No hemos podido conectar. Tus respuestas siguen aquí: inténtalo de nuevo.');
    } finally {
      clearTimeout(limit);
      busy.current = false;
      setSending(false);
    }
  };

  const heading = (title: string, text: string) => (
    <>
      <h2 id="az-title" ref={arrive} tabIndex={-1} className="az-title">{title}</h2>
      <p id="az-text" className="g-soft mt-2 mb-6 text-[15px]">{text}</p>
    </>
  );

  const single = <K extends 'sector' | 'management' | 'ads' | 'budget' | 'timing'>(key: K, options: readonly Option[], o: { cols?: boolean } = {}) => (
    <div role="group" aria-labelledby="az-title" aria-describedby="az-text" onKeyDown={moveWithArrows} className={`az-opts ${o.cols ? 'az-opts--cols' : ''}`}>
      {options.map((opt) => (
        <Choice
          key={opt.id}
          option={opt}
          icon={ICONS[key]?.[opt.id]}
          selected={answers[key] === opt.id}
          onPick={() => update({ [key]: opt.id } as Partial<Answers>, !(key === 'sector' && opt.id === 'otro'))}
        />
      ))}
    </div>
  );

  const next = (label = 'Continuar') => (
    <button type="button" className="btn-main w-full mt-5" disabled={!isStepDone(step, answers)} onClick={() => advance(answers)}>
      {label} <ArrowRight className="w-4 h-4" aria-hidden="true" />
    </button>
  );

  const field = (key: 'name' | 'company' | 'email' | 'website', label: string, props: React.InputHTMLAttributes<HTMLInputElement>, optional = false) => (
    <div>
      <label htmlFor={`az-${key}`} className="g-label">{label}{optional && <span className="opacity-80"> (opcional)</span>}</label>
      <input
        id={`az-${key}`}
        name={key}
        className="g-field"
        value={contact[key]}
        onChange={(e) => setField(key, e.target.value)}
        onBlur={() => checkField(key)}
        required={!optional}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `az-${key}-error` : undefined}
        {...props}
      />
      {errors[key] && <p id={`az-${key}-error`} className="az-error">{errors[key]}</p>}
    </div>
  );

  const confirmScreen = own && (
    <div>
      {heading(`¿Preparamos la propuesta para ${own.company}?`, `Es la empresa que has usado en la demo, del sector «${own.sectorLabel}».`)}
      <div className="az-opts">
        <Choice option={{ id: 'si', label: 'Sí, es mi empresa' }} icon={Check} selected={false} onPick={confirmOwn} />
        <Choice option={{ id: 'no', label: 'No, es para otra empresa' }} icon={ArrowRight} selected={false} onPick={rejectOwn} />
      </div>
    </div>
  );

  const callScreen = calls && (
    <div>
      {heading('¿Cuándo hablamos?', 'Elige día y hora. Después te hacemos unas preguntas rápidas para llegar a la llamada con tu caso estudiado.')}
      {failure && <p role="alert" className="az-failure mb-5 mt-0!">{failure}</p>}
      <CallPicker onPick={(c) => { setFailure(''); setChanging(false); chooseCall(c); }} />
      {changing && <button type="button" className="btn-glass w-full mt-4" onClick={() => setChanging(false)}>Dejarlo como estaba</button>}
    </div>
  );

  const screens = [
    <div key="sector">
      {heading('¿A qué se dedica tu empresa?', 'Queremos conocer un poco mejor tu negocio.')}
      {single('sector', SECTORS, { cols: true })}
      {answers.sector === 'otro' && (
        <form onSubmit={(e) => { e.preventDefault(); advance(answers); }} className="mt-4">
          <label htmlFor="az-sector-other" className="g-label">¿Cuál es tu sector?</label>
          <input
            id="az-sector-other" className="g-field" autoFocus={!revisiting} maxLength={SECTOR_OTHER_MAX} placeholder="Por ejemplo, un taller mecánico" autoComplete="off" enterKeyHint="next"
            value={answers.sectorOther} onChange={(e) => update({ sectorOther: e.target.value })}
          />
        </form>
      )}
      {(answers.sector === 'otro' || revisiting) && next()}
    </div>,

    <div key="services">
      {heading('¿Qué te gustaría conseguir?', 'Selecciona todas las opciones que necesites.')}
      <div role="group" aria-labelledby="az-title" aria-describedby="az-text" onKeyDown={moveWithArrows} className="az-opts">
        {SERVICES.map((s) => {
          const on = answers.services.includes(s.id);
          return (
            <Choice
              key={s.id} option={s} icon={ICONS.services[s.id]} selected={on}
              onPick={() => update({ services: on ? answers.services.filter((x) => x !== s.id) : [...answers.services, s.id] })}
            />
          );
        })}
      </div>
      {next()}
    </div>,

    asksAboutAds(answers.services) ? (
      <div key="ads">
        {heading('¿Actualmente haces publicidad digital?', 'Así podremos partir de lo que ya has probado.')}
        {single('ads', ADS)}
        {revisiting && next()}
      </div>
    ) : (
      <div key="management">
        {heading('¿Cómo gestionas actualmente tus clientes?', 'Así podremos adaptar la solución a tu forma de trabajar.')}
        {single('management', MANAGEMENT)}
        {revisiting && next()}
      </div>
    ),

    <div key="budget">
      {heading('¿Cuánto te gustaría invertir al mes?', 'Nos ayudará a preparar una propuesta adaptada a tu empresa.')}
      {single('budget', BUDGETS)}
      <p className="mt-4 text-sm text-[var(--soft)]">Sin incluir la inversión en plataformas publicitarias.</p>
      {revisiting && next()}
    </div>,

    <div key="timing">
      {heading('¿Cuándo te gustaría empezar?', 'Así ajustamos los plazos de la propuesta.')}
      {single('timing', TIMINGS)}
      {revisiting && next()}
    </div>,

    <form key="contact" onSubmit={submit} noValidate aria-labelledby="az-title">
      {calls ? heading('¿A quién llamamos?', 'Déjanos tus datos para confirmarte la llamada.') : heading('¡Ya casi lo tenemos!', 'Déjanos tus datos para preparar tu análisis personalizado.')}
      <div className="grid gap-4 sm:grid-cols-2">
        {field('name', 'Nombre', { autoComplete: 'name', placeholder: 'Laura Martín', maxLength: 120 })}
        {field('company', 'Nombre de la empresa', { autoComplete: 'organization', placeholder: 'Clínica Marea', maxLength: 160 })}
        <div className="sm:col-span-2">
          <label htmlFor="az-phone" className="g-label">Teléfono</label>
          <div className="flex gap-2">
            <div className="relative shrink-0">
              <select
                className="g-field az-country" aria-label="País del teléfono" autoComplete="country" value={contact.country}
                onChange={(e) => setField('country', e.target.value)}
              >
                {COUNTRIES.map((c) => <option key={c.id} value={c.id}>{c.label} {c.prefix}</option>)}
              </select>
              <span className="az-country__face" aria-hidden="true">{COUNTRIES.find((c) => c.id === contact.country)?.prefix}<ChevronDown className="w-4 h-4" /></span>
            </div>
            <input
              id="az-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="612 345 678" maxLength={25} required className="g-field min-w-0"
              value={contact.phone} onChange={(e) => setField('phone', e.target.value)} onBlur={() => checkField('phone')}
              aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'az-phone-error' : undefined}
            />
          </div>
          {errors.phone && <p id="az-phone-error" className="az-error">{errors.phone}</p>}
        </div>
        {field('email', 'Correo electrónico', { type: 'email', inputMode: 'email', autoComplete: 'email', placeholder: 'laura@clinicamarea.com', maxLength: 254 })}
        {field('website', 'Web o Instagram', { type: 'text', inputMode: 'url', autoComplete: 'url', autoCapitalize: 'none', spellCheck: false, placeholder: '@clinicamarea', maxLength: 300 }, true)}
      </div>

      <details className="az-more">
        <summary>¿Quieres contarnos algo más? <ChevronDown className="w-4 h-4" aria-hidden="true" /></summary>
        <label htmlFor="az-comments" className="sr-only">Cuéntanos algo más</label>
        <textarea id="az-comments" rows={3} maxLength={2000} className="g-field resize-y" placeholder="Lo que nos ayude a entender tu empresa" value={contact.comments} onChange={(e) => setField('comments', e.target.value)} />
      </details>

      {/* Señuelo para bots: fuera de la vista, del teclado y de los lectores de pantalla */}
      <div aria-hidden="true" className="az-trap"><input ref={trap} type="text" name="az_extra" tabIndex={-1} autoComplete="off" defaultValue="" /></div>

      <label className="az-consent">
        <input type="checkbox" checked={contact.commercial} onChange={(e) => setField('commercial', e.target.checked)} />
        <span>Quiero recibir novedades y ofertas de Myofia por correo o WhatsApp. Es opcional y puedo darme de baja cuando quiera.</span>
      </label>

      {failure && <p role="alert" className="az-failure">{failure}</p>}

      <button type="submit" className="btn-main w-full mt-5" disabled={sending} aria-busy={sending}>
        {sending ? <><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Enviando…</> : <>{demo?.submitLabel ?? (calls ? 'Reservar mi llamada' : 'Recibir mi análisis gratuito')} <ArrowRight className="w-4 h-4" aria-hidden="true" /></>}
      </button>
      <p className="mt-3 text-center text-sm text-[var(--soft)]">{calls ? 'Gratis y sin compromiso. No te pedimos ninguna tarjeta.' : 'Sin compromiso. Nuestro equipo revisará tu solicitud.'}</p>
      <p className="mt-4 text-[13px] leading-relaxed text-[var(--soft)]">
        Usaremos tus datos para responder a esta solicitud. Puedes pedir que los borremos cuando quieras.{' '}
        <Link href="/privacidad" target="_blank" className="underline underline-offset-4 hover:text-[var(--accent)]">Política de privacidad</Link>.
      </p>
    </form>,
  ];

  return (
    <div id={FORM_ID} ref={rootRef} className="az-form" role="region" aria-label={demo ? 'Tu propuesta personalizada' : calls ? 'Reserva tu llamada' : 'Análisis gratuito'}>
      {calls && choice && !done && !choosing && (
        <div className="az-slot">
          <CalendarCheck aria-hidden="true" />
          <p>{choice === 'libre' ? 'Te llamamos nosotros' : callLabel(choice)}</p>
          <button type="button" disabled={sending} onClick={() => setChanging(true)}>{choice === 'libre' ? 'Elegir hora' : 'Cambiar'}</button>
        </div>
      )}
      {!done && !asking && !choosing && (
        <div className="az-form__top">
          <button type="button" onClick={back} className="az-back" hidden={step === 0} disabled={sending} aria-label="Volver a la pregunta anterior"><ArrowLeft className="w-5 h-5" aria-hidden="true" /></button>
          <div className="az-progress" role="progressbar" aria-label="Progreso" aria-valuemin={1} aria-valuemax={TOTAL_STEPS} aria-valuenow={step + 1} aria-valuetext={`Paso ${step + 1} de ${TOTAL_STEPS}`}>
            <span style={{ transform: `scaleX(${(step + 1) / TOTAL_STEPS})` }} />
          </div>
          <span className="az-count" aria-hidden="true">{step + 1} de {TOTAL_STEPS}</span>
        </div>
      )}
      <div className="az-form__clip" style={{ height: height ?? undefined }}>
        <div ref={bodyRef} className="az-form__body">
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div
              key={done ? 'done' : asking ? 'empresa' : choosing ? 'llamada' : step}
              custom={dir}
              variants={{
                enter: (d: number) => ({ opacity: 0, x: calm ? 0 : 16 * d }),
                show: { opacity: 1, x: 0, transition: { duration: calm ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] } },
                leave: (d: number) => ({ opacity: 0, x: calm ? 0 : -14 * d, transition: { duration: calm ? 0 : 0.12, ease: 'easeIn' } }),
              }}
              initial="enter"
              animate="show"
              exit="leave"
            >
              {done ? (
                <div>
                  <svg className="az-done" viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="32" cy="32" r="30" /><path d="M20 33.5l8.5 8.5L45 24.5" /></svg>
                  <h2 ref={arrive} tabIndex={-1} className="az-title mt-5">Gracias, {done.name}.</h2>
                  {done.call ? (
                    <div className="az-date">
                      <p>Hemos recibido tu petición de llamada</p>
                      <p className="az-date__when">{callLabel(done.call)}</p>
                      <p>Hora peninsular. Te escribiremos para confirmártela; si prefieres otra, dínoslo en ese mismo mensaje.</p>
                      <a className="btn-glass mt-4" download="llamada-myofia.ics" href={`data:text/calendar;charset=utf-8,${encodeURIComponent(callIcs(done.call, submissionId.current))}`}><CalendarPlus className="w-4 h-4" aria-hidden="true" /> Añadir a mi calendario</a>
                    </div>
                  ) : (
                    <p className="g-soft mt-2 text-[15px]">Hemos recibido tu solicitud. Nuestro equipo revisará tus necesidades y se pondrá en contacto contigo para preparar una propuesta personalizada.</p>
                  )}
                  {done.recommendations.length > 0 && (
                    <>
                      <h3 className="mt-7 font-semibold">Estas son las áreas en las que podemos ayudarte.</h3>
                      <ol className="mt-1">
                        {done.recommendations.map((r, i) => (
                          <li key={r.id} className="az-rec" style={{ animationDelay: `${250 + i * 90}ms` }}>
                            <span className="az-num" aria-hidden="true">0{i + 1}</span>
                            <div><p className="font-semibold">{r.title}</p><p className="g-soft mt-1 text-[15px]">{r.text}</p></div>
                          </li>
                        ))}
                      </ol>
                    </>
                  )}
                  {((booking && !done.call) || whatsapp) && (
                    <div className="mt-6 flex flex-col sm:flex-row gap-3">
                      {booking && !done.call && <a href={booking} target="_blank" rel="noopener noreferrer" onClick={() => measure('meeting_click')} className="btn-main flex-1"><CalendarCheck className="w-4 h-4" aria-hidden="true" /> Reservar una reunión</a>}
                      {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => { measure('whatsapp_click'); metaConversion('Contact', submissionId.current, inDemo ? 'demo' : 'analisis'); }} className="btn-glass flex-1"><MessageCircle className="w-4 h-4" aria-hidden="true" /> Hablar por WhatsApp</a>}
                    </div>
                  )}
                </div>
              ) : asking ? confirmScreen : choosing ? callScreen : screens[step]}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
