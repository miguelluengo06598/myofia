'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, SendHorizontal } from 'lucide-react';
import { SECTORS } from '@/lib/analisis/questions';
import { track } from '@/lib/analisis/track';
import { DEMO_LIMITS, demoSummary, EMPTY_DEMO, FIELD_MAX, GOALS, greeting, normalizeDemo, PERSONALITIES, sampleScript, SECTOR_HINTS, type DemoConfig, type FreeField } from '@/lib/demo/config';
import { goToForm } from './goToForm';
import { onKnown, prefillForm } from './shared';

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface Turnstile { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void }
declare global { interface Window { turnstile?: Turnstile } }

interface Line { from: 'bot' | 'lead'; text: string }

const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));
const plural = (n: number) => `${n} ${n === 1 ? 'mensaje disponible' : 'mensajes disponibles'}`;

/**
 * Asistente de prueba. El saludo se monta aquí y cambia con la configuración sin gastar nada; solo cada mensaje
 * del visitante llega a la API. Los límites los pone el servidor: esta pantalla solo los enseña.
 */
export default function AssistantDemo() {
  const [config, setConfig] = useState<DemoConfig>(EMPTY_DEMO);
  const touched = useRef({ sector: false, company: false });
  const [mode, setMode] = useState<'sample' | 'live'>('sample');
  const [lines, setLines] = useState<Line[]>([]);
  const [left, setLeft] = useState<number>(DEMO_LIMITS.messages);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [ended, setEnded] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [token, setToken] = useState('');
  const [started, setStarted] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const check = useRef<HTMLDivElement>(null);
  const widget = useRef('');
  const sending = useRef(false);
  const retry = useRef<{ id: string; text: string } | null>(null);

  const set = <K extends keyof DemoConfig>(k: K, v: DemoConfig[K]) => {
    if (k === 'sector' || k === 'company') touched.current[k as 'sector' | 'company'] = true;
    setConfig((c) => ({ ...c, [k]: v }));
  };

  // Lo que ya se contestó en el cuestionario, salvo que aquí se haya escrito otra cosa
  useEffect(() => onKnown((k) => setConfig((c) => ({
    ...c,
    sector: !touched.current.sector && k.sector ? k.sector : c.sector,
    company: !touched.current.company && k.company ? k.company.slice(0, FIELD_MAX.company) : c.company,
  }))), []);

  // Hasta que la sección se acerca no se pregunta nada al servidor
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      fetch('/api/public/demo').then((r) => r.json()).then((s) => {
        if (s.mode !== 'live') return;
        setMode('live');
        if (!s.started) return;
        setStarted(true);
        setLeft(s.left);
        setLines(s.turns.flatMap((t: { question: string; reply: string }): Line[] => [{ from: 'lead', text: t.question }, { from: 'bot', text: t.reply }]));
        if (s.left === 0 || s.seconds === 0) setEnded(true);
        else setEndsAt(Date.now() + s.seconds * 1000);
      }).catch(() => {});
    }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Comprobación de Cloudflare: solo si la IA está encendida y aún no ha empezado
  const needsCheck = mode === 'live' && !started && !!SITE_KEY;
  useEffect(() => {
    if (!needsCheck || !check.current) return;
    let alive = true;
    const render = () => {
      if (!alive || !check.current || !window.turnstile || widget.current) return;
      widget.current = window.turnstile.render(check.current, {
        sitekey: SITE_KEY, theme: 'dark', size: 'flexible', language: 'es', appearance: 'interaction-only',
        callback: (t: string) => setToken(t), 'expired-callback': () => setToken(''), 'error-callback': () => setToken(''),
      });
    };
    if (window.turnstile) render();
    else {
      let s = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SRC}"]`);
      if (!s) { s = document.createElement('script'); s.src = TURNSTILE_SRC; s.async = true; document.head.appendChild(s); }
      s.addEventListener('load', render);
    }
    return () => {
      alive = false;
      if (widget.current) { window.turnstile?.remove(widget.current); widget.current = ''; }
    };
  }, [needsCheck]);

  useEffect(() => {
    if (!endsAt || ended) return;
    const tick = () => {
      const s = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSeconds(s);
      if (s === 0 && !sending.current) setEnded(true);
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [endsAt, ended, busy]);

  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [lines, busy, ended]);

  const script = sampleScript(normalizeDemo(config));
  const asked = lines.filter((l) => l.from === 'lead').map((l) => l.text);
  const toSample = useCallback(() => { setMode('sample'); setLines([]); setEnded(false); setEndsAt(null); }, []);

  const playSample = (i: number) => {
    if (busy) return;
    if (!asked.length) track('demo_start');
    const { question, reply } = script[i];
    setLines((l) => [...l, { from: 'lead', text: question }]);
    setBusy(true);
    setTimeout(() => {
      setLines((l) => [...l, { from: 'bot', text: reply }]);
      setBusy(false);
      if (asked.length + 1 >= script.length) setEnded(true);
    }, 700);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const message = text.trim();
    if (!message || sending.current || ended) return;
    if (needsCheck && !token) return setNotice('Un segundo: estamos comprobando que eres una persona.');
    sending.current = true;
    setBusy(true);
    setNotice('');
    setText('');
    setLines((l) => [...l, { from: 'lead', text: message }]);
    // Si se perdió la respuesta, se repite el mismo identificador y no se paga dos veces
    const id = retry.current?.text === message ? retry.current.id : uuid();
    retry.current = { id, text: message };
    const undo = (why: string, again = false) => {
      if (!again) retry.current = null;
      setLines((l) => l.slice(0, -1));
      setText(message);
      setNotice(why);
    };
    try {
      const res = await fetch('/api/public/demo', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(25_000),
        body: JSON.stringify({ id, text: message, config, token: needsCheck ? token : undefined }),
      });
      const data = await res.json();
      if (typeof data.left === 'number') { setLeft(data.left); setStarted(true); }
      if (res.ok) {
        retry.current = null;
        if (!started) { track('demo_start'); setStarted(true); }
        setLines((l) => [...l, { from: 'bot', text: data.reply }]);
        if (typeof data.seconds === 'number') setEndsAt(Date.now() + data.seconds * 1000);
        if (data.left === 0) setEnded(true);
      } else if (data.code === 'sample') {
        toSample();
        setNotice('La IA en directo no está disponible ahora. Esta es una conversación de ejemplo.');
      } else if (data.code === 'ended' || data.code === 'used') {
        undo(data.error);
        setText('');
        setEnded(true);
      } else undo(data.error || 'No hemos podido enviarlo. Inténtalo de nuevo.', data.code === 'busy');
    } catch {
      undo('No hemos podido conectar. Inténtalo de nuevo.', true);
    } finally {
      if (needsCheck && widget.current) { setToken(''); window.turnstile?.reset(widget.current); }
      sending.current = false;
      setBusy(false);
    }
  };

  const want = () => {
    const c = normalizeDemo(config);
    track('demo_cta');
    prefillForm({ sector: c.sector, company: c.company, services: ['whatsapp'], comments: demoSummary(c) });
    goToForm();
  };

  const input = (k: FreeField, label: string, placeholder: string) => (
    <div>
      <label htmlFor={`demo-${k}`} className="g-label">{label}</label>
      {k === 'services'
        ? <textarea id={`demo-${k}`} rows={2} className="g-field resize-none" maxLength={FIELD_MAX[k]} placeholder={placeholder} value={config[k]} onChange={(e) => set(k, e.target.value)} />
        : <input id={`demo-${k}`} className="g-field" maxLength={FIELD_MAX[k]} placeholder={placeholder} autoComplete="off" value={config[k]} onChange={(e) => set(k, e.target.value)} />}
    </div>
  );
  const choices = <K extends 'personality' | 'goal'>(k: K, label: string, options: readonly { id: string; label: string }[]) => (
    <fieldset>
      <legend className="g-label">{label}</legend>
      <div className="az-chips">
        {options.map((o) => (
          <label key={o.id} className="az-chip"><input type="radio" name={`demo-${k}`} checked={config[k] === o.id} onChange={() => set(k, o.id as DemoConfig[K])} /><span>{o.label}</span></label>
        ))}
      </div>
    </fieldset>
  );

  const live = mode === 'live';
  return (
    <div ref={root} className="az-lab">
      <div className="az-lab__setup" role="group" aria-label="Configura tu asistente">
        <div className="az-lab__pair">
          {input('company', 'Nombre de la empresa', 'Clínica Marea')}
          <div>
            <label htmlFor="demo-sector" className="g-label">Sector</label>
            <select id="demo-sector" className="g-field" value={config.sector} onChange={(e) => set('sector', e.target.value as DemoConfig['sector'])}>{SECTORS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
          </div>
        </div>
        <div className="az-lab__pair">
          {input('assistant', 'Nombre del asistente', 'Sara')}
          {input('hours', 'Horario', SECTOR_HINTS[config.sector].hours)}
        </div>
        {input('services', 'Servicios que ofreces', SECTOR_HINTS[config.sector].services)}
        {choices('personality', 'Personalidad', PERSONALITIES)}
        {choices('goal', 'Objetivo', GOALS)}
        <p className="text-[13px] leading-relaxed text-[var(--soft)]">Prueba con datos inventados: no escribas información personal ni de clientes.</p>
      </div>

      <div className="az-chat" role="region" aria-label="Simulador de conversación">
        <div className="az-chat__top">
          <span className="az-chat__face"><Bot aria-hidden="true" /></span>
          <div className="min-w-0"><p className="truncate font-semibold">{config.assistant.trim() || EMPTY_DEMO.assistant}</p><p className="truncate text-[13px] text-[var(--soft)]">{config.company.trim() || 'Tu empresa'}</p></div>
          <span className="az-chat__badge">{live ? 'Demostración con IA' : 'Simulación'}</span>
        </div>
        <div ref={log} className="az-chat__log" role="log" aria-live="polite" tabIndex={0} aria-label="Mensajes">
          <p className="az-msg"><span className="sr-only">Asistente: </span>{greeting({ ...config, assistant: config.assistant.trim() || EMPTY_DEMO.assistant, company: config.company.trim() })}</p>
          {lines.map((l, i) => <p key={i} className={`az-msg ${l.from === 'lead' ? 'az-msg--lead' : ''}`}><span className="sr-only">{l.from === 'bot' ? 'Asistente: ' : 'Tú: '}</span>{l.text}</p>)}
          {busy && <p className="az-msg az-typing" aria-label="El asistente está escribiendo"><i /><i /><i /></p>}
        </div>

        {ended ? (
          <div className="az-chat__end">
            <p className="az-chat__ask">¿Te imaginas este asistente trabajando para tu empresa las 24 horas?</p>
            {notice && <p className="mt-2 text-sm text-[var(--soft)]">{notice}</p>}
            <button type="button" className="btn-main w-full mt-4" onClick={want}>Quiero este asistente para mi empresa <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" /></button>
          </div>
        ) : live ? (
          <form className="az-chat__form" onSubmit={send}>
            <div ref={check} className="az-chat__check" />
            {notice && <p role="alert" className="az-chat__notice">{notice}</p>}
            <div className="flex gap-2">
              <label htmlFor="demo-text" className="sr-only">Escribe como si fueras un cliente</label>
              <input id="demo-text" className="g-field min-w-0" maxLength={DEMO_LIMITS.messageChars} placeholder="Escribe un mensaje" autoComplete="off" enterKeyHint="send" value={text} onChange={(e) => setText(e.target.value)} />
              <button type="submit" className="az-send" disabled={busy || !text.trim()} aria-label="Enviar"><SendHorizontal aria-hidden="true" /></button>
            </div>
            <p className="az-chat__count">Demostración gratuita · {plural(left)}{seconds !== null && <span className="tabular-nums"> · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>}</p>
          </form>
        ) : (
          <div className="az-chat__form">
            {notice && <p role="status" className="az-chat__notice">{notice}</p>}
            <div className="az-chat__picks" role="group" aria-label="Preguntas de ejemplo">
              {script.map((s, i) => !asked.includes(s.question) && <button key={s.question} type="button" disabled={busy} onClick={() => playSample(i)}>{s.question}</button>)}
            </div>
            <p className="az-chat__count">Conversación de ejemplo: las respuestas están preparadas a partir de tus datos.</p>
          </div>
        )}
      </div>
    </div>
  );
}
