'use client';

import { useEffect, useRef, useState } from 'react';
import { Bot, Send, UserRound, X } from 'lucide-react';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { cn } from '@/lib/utils';
import { PHASES, type Contact, type Phase, type Sender } from './data';

const WHO: Record<Sender, string> = { bot: 'Bot', lead: 'Contacto', team: 'Equipo' };

export default function ContactDrawer({ contact, onClose, onPhase, onBot, onSend }: {
  contact: Contact;
  onClose: () => void;
  onPhase: (phase: Phase) => void;
  onBot: (on: boolean) => void;
  onSend: (text: string) => void;
}) {
  const [text, setText] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  useEscapeKey(true, onClose);

  // El foco entra en la ficha al abrirla y vuelve a donde estaba al cerrarla
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    return () => before?.focus();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [contact.messages.length]);

  const keepFocus = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const items = dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), select, input');
    if (!items?.length) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    onSend(value);
    setText('');
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 flex items-end sm:items-stretch sm:justify-end" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="crm-contact-title"
        tabIndex={-1}
        onKeyDown={keepFocus}
        onClick={(e) => e.stopPropagation()}
        className="card-liquid pn-drawer w-full sm:max-w-lg h-[92dvh] sm:h-auto flex flex-col overflow-hidden outline-none"
      >
        <div className="px-5 pt-5 pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="crm-contact-title" className="text-xl font-semibold truncate">{contact.name}</h2>
              <p className="text-sm text-white/70 mt-0.5">{contact.interest} · llega desde {contact.source}</p>
            </div>
            <button type="button" onClick={onClose} className="w-10 h-10 -mr-2 -mt-1 flex items-center justify-center rounded-lg text-white/70 hover:text-white cursor-pointer" aria-label="Cerrar">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-sm">
            <label htmlFor="crm-phase" className="text-white/70">Fase</label>
            <select id="crm-phase" value={contact.phase} onChange={(e) => onPhase(e.target.value as Phase)} className="w-full rounded-lg border border-[var(--portal-line-strong)] px-3 py-2">
              {PHASES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <span className="text-white/70">Siguiente</span>
            <span className="font-medium">{contact.next}</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5" role="log" aria-label={`Conversación de WhatsApp con ${contact.name}`}>
          <ul className="space-y-3">
            {contact.messages.map((m, i) => (
              <li key={i} className={cn('pn-in w-fit max-w-[85%]', m.from !== 'lead' && 'ml-auto')}>
                <span className={cn('block text-xs text-white/70 mb-1', m.from !== 'lead' && 'text-right')}>{m.from === 'lead' ? contact.name : WHO[m.from]}</span>
                <p className={cn('rounded-2xl px-3.5 py-2.5 text-sm leading-snug', {
                  'bg-[#26321b] text-[#ecf2e0] rounded-tl-md': m.from === 'lead',
                  'bg-[#d3ff3c] text-[#0c1208] rounded-tr-md': m.from === 'bot',
                  'bg-[#ecf2e0] text-[#0c1208] rounded-tr-md': m.from === 'team',
                })}>
                  {m.text}
                </p>
              </li>
            ))}
          </ul>
          <div ref={endRef} />
        </div>

        <div className="px-5 py-4 border-t border-white/10 shrink-0" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 16px)' }}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium inline-flex items-center gap-2">
              {contact.bot ? <Bot className="w-4 h-4" aria-hidden="true" /> : <UserRound className="w-4 h-4" aria-hidden="true" />}
              {contact.bot ? 'Responde el bot' : 'Lo lleva tu equipo'}
            </p>
            <button type="button" onClick={() => onBot(!contact.bot)} className="pn-btn">
              {contact.bot ? 'Atender yo' : 'Devolver al bot'}
            </button>
          </div>
          {!contact.bot && (
            <form onSubmit={send} className="mt-3 flex gap-2">
              <label htmlFor="crm-reply" className="sr-only">Mensaje para {contact.name}</label>
              <input id="crm-reply" value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe un mensaje" autoComplete="off" className="flex-1 min-w-0 rounded-lg border border-[var(--portal-line-strong)] px-3 py-2.5 text-sm" />
              <button type="submit" disabled={!text.trim()} className="portal-cta rounded-lg w-11 h-11 flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-default" aria-label="Enviar mensaje de prueba">
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
