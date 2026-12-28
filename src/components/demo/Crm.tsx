'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { companyOf, LEAD_NAME, type DemoConfig } from '@/lib/demo/config';
import { COLUMNS, FOLLOW_UPS, sampleCards, type Card, type Source } from '@/lib/demo/crm';
import type { Facts } from '@/lib/demo/rules';
import type { Booking, Line } from './state';
import { Heading } from './ui';

const SOURCES: Source[] = ['Instagram Ads', 'Facebook Ads', 'TikTok Ads'];
const TABS = ['Contactos', 'Tareas', 'Seguimiento', 'Origen'] as const;

/** Fase 6. CRM aislado: contactos inventados en memoria, sin ninguna conexión con el CRM real. */
export default function Crm({ config, facts, booking, lines, messages, focus, onUse }: { config: DemoConfig; facts: Facts; booking: Booking | null; lines: Line[]; messages: number; focus: boolean; onUse: () => void }) {
  const mine: Card = {
    id: 'lucia', name: LEAD_NAME, service: booking?.service ?? facts.service, source: 'Instagram Ads', column: facts.stage, next: facts.next,
    reminder: booking ? `El día antes de la cita, a las ${booking.time}` : 'Mañana, si no contesta', talk: lines,
  };
  const [cards, setCards] = useState<Card[]>(() => [mine, ...sampleCards(config)]);
  const [column, setColumn] = useState(facts.stage as number);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Contactos');
  const [open, setOpen] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [off, setOff] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const card = cards.find((c) => c.id === open);

  useEffect(() => { if (open) dialog.current?.showModal(); }, [open]);

  const show = (id: string) => { setOpen(id); onUse(); };
  const move = (id: string, to: number) => { setCards((all) => all.map((c) => (c.id === id ? { ...c, column: to } : c))); setColumn(to); };
  const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const metrics: [string, number][] = [
    ['Contactos', cards.length],
    ['Conversaciones', cards.filter((c) => c.talk.length || (c.id === 'lucia' && messages > 0)).length],
    ['Oportunidades', cards.filter((c) => c.column === 2 || c.column === 3).length],
    ['Citas', cards.filter((c) => c.column === 3).length],
    ['Tareas pendientes', cards.length - done.length],
  ];

  const item = (c: Card) => (
    <li key={c.id}>
      <button type="button" className="dm-card" data-mine={c.id === 'lucia'} onClick={() => show(c.id)}>
        <strong>{c.name}</strong><span>{c.service}</span><small>{c.source}</small>
      </button>
    </li>
  );

  const tasks = (
    <section className="dm-box" data-tab="Tareas" aria-labelledby="dm-tasks">
      <h2 id="dm-tasks">Tareas pendientes</h2>
      <ul className="dm-tasks">
        {cards.map((c) => <li key={c.id}><label><input type="checkbox" checked={done.includes(c.id)} onChange={() => { setDone((d) => flip(d, c.id)); onUse(); }} /><span><strong>{c.next}</strong><small>{c.name}</small></span></label></li>)}
      </ul>
    </section>
  );
  const follow = (
    <section className="dm-box" data-tab="Seguimiento" aria-labelledby="dm-follow">
      <h2 id="dm-follow">Seguimiento automático</h2>
      <ul className="dm-follow">
        {FOLLOW_UPS.map((f) => (
          <li key={f.id}>
            <button type="button" role="switch" aria-checked={!off.includes(f.id)} onClick={() => { setOff((o) => flip(o, f.id)); onUse(); }}><span><strong>{f.name}</strong><small>{f.when}</small></span><i aria-hidden="true" /></button>
            <p>{f.text.replace('{nombre}', LEAD_NAME)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
  const origin = (
    <section className="dm-box" data-tab="Origen" aria-labelledby="dm-origin">
      <h2 id="dm-origin">Origen de los contactos</h2>
      <ul className="dm-origin">
        {SOURCES.map((s) => { const n = cards.filter((c) => c.source === s).length; return <li key={s}><span>{s}</span><b>{n}</b><i style={{ width: `${(n / cards.length) * 100}%` }} /></li>; })}
      </ul>
    </section>
  );

  return (
    <div className="dm-crm" data-tab={tab}>
      <div className="dm-crm__head">
        <div><Heading title="Todo queda organizado en tu CRM." text={`${LEAD_NAME} ya está en su columna. Abre su ficha: guarda de dónde vino, qué habló y qué toca ahora.`} focus={focus} /></div>
        <p className="dm-env">Entorno de demostración · Datos ficticios</p>
      </div>

      <section className="dm-board" aria-label={`CRM de demostración de ${companyOf(config)}`}>
        <dl className="dm-metrics">{metrics.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

        <div className="dm-tabs" role="group" aria-label="Vista del CRM">{TABS.map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>

        <div data-tab="Contactos">
          {/* Móvil: una columna cada vez, con su propio selector */}
          <div className="dm-pick" role="group" aria-label="Fase">
            {COLUMNS.map((n, i) => <button key={n} type="button" aria-pressed={column === i} onClick={() => setColumn(i)}>{n}<b>{cards.filter((c) => c.column === i).length}</b></button>)}
          </div>
          <div className="dm-kanban">
            {COLUMNS.map((n, i) => {
              const list = cards.filter((c) => c.column === i);
              return (
                <section key={n} data-show={column === i} aria-label={n}>
                  <h2>{n}<b>{list.length}</b></h2>
                  <ul>{list.map(item)}</ul>
                  {!list.length && <p className="dm-small">Nadie en esta fase</p>}
                </section>
              );
            })}
          </div>
        </div>
        <div className="dm-boxes">{tasks}{follow}{origin}</div>
      </section>

      <dialog ref={dialog} className="dm-sheet" aria-labelledby="dm-sheet-title" onClose={() => setOpen(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {card && (
          <div className="dm-sheet__in">
            <div className="dm-sheet__top">
              <span className="dm-avatar" aria-hidden="true">{card.name[0]}</span>
              <div className="min-w-0"><h2 id="dm-sheet-title">{card.name}</h2><p className="dm-small">Contacto ficticio</p></div>
              <button type="button" className="az-round" onClick={() => dialog.current?.close()} aria-label="Cerrar ficha"><X aria-hidden="true" /></button>
            </div>
            <dl className="dm-facts">
              {[['Servicio', card.service], ['Origen', card.source], ...(card.id === 'lucia' ? [['Reserva', booking ? `${booking.day} ${booking.date}, ${booking.time}. ${booking.meeting}` : 'Sin reserva todavía']] : []), ['Próxima acción', card.next], ['Recordatorio', card.reminder]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <h3>Fase</h3>
            <div className="dm-chips">{COLUMNS.map((n, i) => <label key={n} className="dm-chip"><input type="radio" name="dm-column" checked={card.column === i} onChange={() => move(card.id, i)} /><span>{n}</span></label>)}</div>
            <h3>Conversación</h3>
            {card.talk.length ? <div className="dm-talk">{card.talk.map((l, i) => <p key={i} className={`az-msg ${l.from === 'lead' ? 'az-msg--lead' : ''}`}><span className="sr-only">{l.from === 'bot' ? 'Asistente: ' : `${card.name}: `}</span>{l.text}</p>)}</div>
              : <p className="dm-small">{card.id === 'lucia' && messages ? 'La conversación se borra al recargar la página. En tu CRM quedaría guardada aquí.' : 'Todavía no ha escrito. Aquí aparecería la conversación entera.'}</p>}
          </div>
        )}
      </dialog>
    </div>
  );
}
