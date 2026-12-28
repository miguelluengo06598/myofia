'use client';

import { useEffect, useRef, useState } from 'react';
import { Bot, SendHorizontal } from 'lucide-react';
import { assistantOf, companyOf, DEMO_LIMITS, greeting, LEAD_NAME, type DemoConfig } from '@/lib/demo/config';
import { QUICK_REPLIES, ruleReply, type Facts } from '@/lib/demo/rules';
import { chatKey, type Line } from './state';
import { Heading, LeadCard } from './ui';

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface Turnstile { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void }
declare global { interface Window { turnstile?: Turnstile } }

const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));

interface Props {
  config: DemoConfig;
  facts: Facts;
  lines: Line[];
  used: number;
  chatFor: string;
  focus: boolean;
  /** Añade lo hablado. `how` dice quién contestó. */
  onTurn: (question: string, reply: string, how: 'ia' | 'guion', used: number) => void;
  /** Recupera del servidor una conversación con IA empezada antes de recargar */
  onRestore: (lines: Line[], used: number) => void;
}

/**
 * Fase 4. Cada mensaje va a la IA si está encendida y queda margen; si no, contestan las reglas locales y se avisa.
 * Los límites los pone el servidor: esta pantalla solo los enseña.
 */
export default function Chat({ config, facts, lines, used, chatFor, focus, onTurn, onRestore }: Props) {
  const [mode, setMode] = useState<'guion' | 'ia'>('guion');
  const [started, setStarted] = useState(false);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [pending, setPending] = useState('');
  const [text, setText] = useState('');
  const [notice, setNotice] = useState('');

  const box = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const check = useRef<HTMLDivElement>(null);
  const widget = useRef('');
  /** Justificante de Cloudflare: vale para un envío */
  const token = useRef('');
  const sending = useRef(false);
  const retry = useRef<{ id: string; text: string } | null>(null);
  const alive = useRef(true);
  const left = Math.max(0, DEMO_LIMITS.messages - used);
  const busy = !!pending;

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  // ¿IA en directo, respuestas predefinidas o conversación ya empezada?
  useEffect(() => {
    let current = true;
    fetch('/api/public/demo').then((r) => r.json()).then((s) => {
      if (!current || s.mode !== 'live' || sending.current) return;
      if (!s.started) { if (used === 0) setMode('ia'); return; }
      // Ya habló hoy con la IA sobre otra empresa: no se mezclan, y el límite diario sigue contando
      if (chatFor && chatFor !== chatKey(config)) return;
      if (!lines.length && s.turns.length) onRestore(s.turns.flatMap((t: { question: string; reply: string }): Line[] => [{ from: 'lead', text: t.question }, { from: 'bot', text: t.reply }]), Math.max(used, DEMO_LIMITS.messages - s.left));
      if (s.left === 0 || s.seconds === 0) return;
      setStarted(true);
      setMode('ia');
      setEndsAt(Date.now() + s.seconds * 1000);
    }).catch(() => {});
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Comprobación de Cloudflare: solo si la IA está encendida y aún no ha empezado
  const needsCheck = mode === 'ia' && !started && !!SITE_KEY;
  useEffect(() => {
    if (!needsCheck || !check.current) return;
    let current = true;
    const render = () => {
      if (!current || !check.current || !window.turnstile || widget.current) return;
      widget.current = window.turnstile.render(check.current, {
        sitekey: SITE_KEY, theme: 'dark', size: 'flexible', language: 'es', appearance: 'interaction-only',
        callback: (t: string) => { token.current = t; }, 'expired-callback': () => { token.current = ''; }, 'error-callback': () => { token.current = ''; },
      });
    };
    if (window.turnstile) render();
    else {
      let s = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SRC}"]`);
      if (!s) { s = document.createElement('script'); s.src = TURNSTILE_SRC; s.async = true; document.head.appendChild(s); }
      s.addEventListener('load', render);
      // Bloqueada por el navegador o la red: la demo sigue con respuestas predefinidas
      s.addEventListener('error', () => { if (current) setMode('guion'); });
    }
    return () => {
      current = false;
      if (widget.current) { window.turnstile?.remove(widget.current); widget.current = ''; }
    };
  }, [needsCheck]);

  useEffect(() => {
    if (!endsAt || mode !== 'ia') return;
    const tick = () => {
      const s = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSeconds(s);
      if (s === 0 && !sending.current) { setMode('guion'); setNotice('Se ha acabado el tiempo con la IA. Seguimos con respuestas predefinidas.'); }
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [endsAt, mode]);

  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [lines, pending]);

  const byRules = async (message: string) => {
    await new Promise((r) => setTimeout(r, 650)); // el tiempo justo de ver que escribe
    if (alive.current) onTurn(message, ruleReply(config, message, facts.preference), 'guion', used + 1);
  };

  const send = async (raw: string) => {
    const message = raw.trim();
    if (!message || sending.current || left === 0) return;
    sending.current = true;
    setPending(message);
    box.current?.scrollIntoView({ block: 'nearest' });
    setNotice('');
    setText('');
    const giveBack = (why: string) => { setText(message); setNotice(why); };
    try {
      if (mode === 'guion') return await byRules(message);
      // La comprobación suele acabar antes de que se escriba; si no, se espera un poco
      for (let i = 0; needsCheck && !token.current && i < 40; i++) await new Promise((r) => setTimeout(r, 200));
      if (!alive.current) return;
      if (needsCheck && !token.current) {
        if (widget.current) return giveBack('Falta comprobar que eres una persona. Complétalo y vuelve a enviarlo.');
        setMode('guion');
        return await byRules(message);
      }
      // Si se perdió la respuesta, se repite el mismo identificador y no se paga dos veces
      const id = retry.current?.text === message ? retry.current.id : uuid();
      retry.current = { id, text: message };
      const res = await fetch('/api/public/demo', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(25_000),
        body: JSON.stringify({ id, text: message, config, token: needsCheck ? token.current : undefined }),
      });
      const data = await res.json();
      if (!alive.current) return;
      if (typeof data.left === 'number') setStarted(true);
      if (res.ok) {
        retry.current = null;
        if (typeof data.seconds === 'number') setEndsAt(Date.now() + data.seconds * 1000);
        onTurn(message, data.reply, 'ia', Math.max(used + 1, DEMO_LIMITS.messages - data.left));
      } else if (['sample', 'used', 'ended'].includes(data.code)) {
        // Sin margen para la IA: la demo sigue igual, con respuestas predefinidas
        setMode('guion');
        setNotice(data.code === 'used' ? 'Ya has probado la IA hoy. Seguimos con respuestas predefinidas.' : 'La IA no está disponible ahora. Seguimos con respuestas predefinidas.');
        await byRules(message);
      } else {
        if (data.code !== 'busy') retry.current = null;
        giveBack(data.error || 'No hemos podido enviarlo. Inténtalo de nuevo.');
      }
    } catch {
      if (alive.current) giveBack('No hemos podido conectar. Inténtalo de nuevo.');
    } finally {
      if (needsCheck && widget.current) { token.current = ''; window.turnstile?.reset(widget.current); }
      sending.current = false;
      if (alive.current) setPending('');
    }
  };

  const ai = mode === 'ia';
  return (
    <div className="dm-split dm-split--chat">
      <div className="dm-copy">
        <Heading title="Tu empresa puede responder en cualquier momento." text={`Sigues siendo ${LEAD_NAME}. Escribe a ${assistantOf(config)} como lo haría tu cliente y mira cómo cambia su ficha.`} focus={focus} />
        <LeadCard facts={facts} booking={null} compact />
      </div>

      <div className="dm-view">
        <section ref={box} className="dm-chat" aria-label={`Conversación con ${assistantOf(config)}`}>
          <div className="dm-chat__top">
            <span className="dm-avatar"><Bot aria-hidden="true" /></span>
            <div className="min-w-0"><p className="truncate font-semibold">{assistantOf(config)}</p><p className="dm-small truncate">Asistente virtual de {companyOf(config)}</p></div>
            <span className="dm-fake" data-live={ai}>{ai ? 'IA en directo' : 'Respuestas predefinidas'}</span>
          </div>

          <div ref={log} className="dm-chat__log" role="log" aria-live="polite" tabIndex={0} aria-label="Mensajes">
            <p className="az-msg"><span className="sr-only">Asistente: </span>{greeting(config)}</p>
            {lines.map((l, i) => <p key={i} className={`az-msg dm-in ${l.from === 'lead' ? 'az-msg--lead' : ''}`}><span className="sr-only">{l.from === 'bot' ? 'Asistente: ' : 'Tú: '}</span>{l.text}</p>)}
            {pending && <p className="az-msg az-msg--lead dm-in">{pending}</p>}
            {pending && <p className="az-msg az-typing"><i /><i /><i /><span className="sr-only">El asistente está escribiendo</span></p>}
          </div>

          <form className="dm-chat__form" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
            <div ref={check} />
            {notice && <p role="status" className="dm-chat__notice">{notice}</p>}
            {left > 0 ? (
              <>
                <div className="dm-quick" role="group" aria-label="Respuestas rápidas">
                  {QUICK_REPLIES.filter((q) => !lines.some((l) => l.from === 'lead' && l.text === q)).map((q) => <button key={q} type="button" disabled={busy} onClick={() => void send(q)}>{q}</button>)}
                </div>
                <div className="flex gap-2">
                  <label htmlFor="dm-text" className="sr-only">Escribe como si fueras {LEAD_NAME}</label>
                  <input id="dm-text" className="g-field min-w-0" maxLength={DEMO_LIMITS.messageChars} placeholder={`Escribe como ${LEAD_NAME}`} autoComplete="off" enterKeyHint="send" value={text} onChange={(e) => setText(e.target.value)} />
                  <button type="submit" className="dm-send" disabled={busy || !text.trim()} aria-label="Enviar mensaje"><SendHorizontal aria-hidden="true" /></button>
                </div>
              </>
            ) : <p className="dm-chat__end">Has usado los {DEMO_LIMITS.messages} mensajes de la demo. Continúa para reservar la cita.</p>}
            <p className="dm-small">
              {left > 0 && <>{left === 1 ? 'Queda 1 mensaje' : `Quedan ${left} mensajes`}. </>}
              {ai && seconds !== null && <span className="tabular-nums">Tiempo con la IA: {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}. </span>}
              No escribas datos personales reales.
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}
