'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, Plus, RotateCcw, UserRound } from 'lucide-react';
import { Page, Tabs } from '@/components/portal/ui';
import { cn } from '@/lib/utils';
import ContactDrawer from './ContactDrawer';
import TemplatesPanel from './TemplatesPanel';
import { ARRIVALS, CONTACTS, GREETING, PHASES, TEMPLATES, type Contact, type Template } from './data';

/** Demo comercial del CRM: todo vive en memoria y vuelve al inicio al recargar. No llama a ninguna API. */
export default function CrmDemo() {
  const [tab, setTab] = useState<'contactos' | 'plantillas'>('contactos');
  const [contacts, setContacts] = useState<Contact[]>(CONTACTS);
  const [templates, setTemplates] = useState<Template[]>(TEMPLATES);
  const [openId, setOpenId] = useState<string | null>(null);
  const arrivals = useRef(0);
  /** Guiones en marcha, por contacto */
  const timers = useRef<Record<string, number[]>>({});

  const stopScript = (id: string) => {
    timers.current[id]?.forEach((t) => window.clearTimeout(t));
    delete timers.current[id];
  };
  const stopAll = () => Object.keys(timers.current).forEach(stopScript);
  useEffect(() => stopAll, []); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = (id: string, change: (c: Contact) => Contact) => setContacts((all) => all.map((c) => (c.id === id ? change(c) : c)));
  const close = useCallback(() => setOpenId(null), []);

  const reset = () => {
    stopAll();
    arrivals.current = 0;
    setContacts(CONTACTS);
    setTemplates(TEMPLATES);
    setOpenId(null);
  };

  /** Entra un contacto y el bot lo lleva hasta la cita. Si alguien pulsa «Atender yo», el guion se detiene. */
  const simulate = () => {
    const n = arrivals.current++;
    const who = ARRIVALS[n % ARRIVALS.length]!;
    const id = `sim-${n}`;
    setTab('contactos');
    setContacts((all) => [
      { ...who, id, interest: 'Sin indicar', phase: 'nuevo', next: 'El bot va a responder', bot: true, messages: [{ from: 'lead', text: 'Hola, he visto vuestro anuncio' }] },
      ...all,
    ]);
    setOpenId(id);

    const script: Partial<Contact>[] = [
      { phase: 'respondido', next: 'Saber qué le interesa', messages: [{ from: 'bot', text: GREETING }] },
      { interest: who.interest, next: 'Proponer hora', messages: [{ from: 'lead', text: who.interest }] },
      { next: 'Esperar a que elija hora', messages: [{ from: 'bot', text: 'Tengo el viernes a las 11:00 o a las 18:00. ¿Cuál prefieres?' }] },
      { next: 'Confirmar la cita', messages: [{ from: 'lead', text: 'A las 18:00' }] },
      { phase: 'cita', next: 'Enviar recordatorio el jueves', messages: [{ from: 'bot', text: 'Hecho. Te esperamos el viernes a las 18:00.' }] },
    ];
    timers.current[id] = script.map((step, i) =>
      window.setTimeout(() => patch(id, (c) => ({ ...c, ...step, messages: [...c.messages, ...step.messages!] })), 1500 * (i + 1))
    );
  };

  /** Al atender una persona, el guion simulado de ese contacto ya no continúa aunque se devuelva al bot. */
  const setBot = (id: string, on: boolean) => {
    if (!on) stopScript(id);
    patch(id, (c) => ({ ...c, bot: on, next: on ? 'El bot sigue la conversación' : 'Responder desde el equipo' }));
  };

  const open = contacts.find((c) => c.id === openId) ?? null;

  return (
    <>
      <Page
        title="Demo del CRM"
        subtitle="Para enseñar en una reunión. Los datos son inventados."
        tabs={<Tabs label="Vista" value={tab} onChange={setTab} items={[{ id: 'contactos', label: 'Contactos' }, { id: 'plantillas', label: 'Plantillas' }]} />}
        actions={
          <>
            <button type="button" onClick={reset} aria-label="Reiniciar la demo" className="pn-btn">
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Reiniciar</span>
            </button>
            <button type="button" onClick={simulate} className="pn-btn portal-cta">
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Simular <span className="hidden sm:inline">contacto nuevo</span></span>
            </button>
          </>
        }
      >
        {tab === 'contactos' ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4 md:gap-4">
            {PHASES.map((p) => {
              const list = contacts.filter((c) => c.phase === p.id);
              return (
                <section key={p.id} aria-labelledby={`fase-${p.id}`} className="min-w-0">
                  <h2 id={`fase-${p.id}`} className="flex items-center justify-between border-b border-[var(--portal-line-strong)] pb-2 mb-3 text-sm font-semibold">
                    {p.label}
                    <span className="text-white/70 font-normal tabular-nums">{list.length}</span>
                  </h2>
                  {list.length === 0 && <p className="text-sm text-white/70">Nadie en esta fase</p>}
                  <ul className="space-y-3">
                    {list.map((c) => (
                      <li key={c.id}>
                        <button type="button" onClick={() => setOpenId(c.id)} className="card-liquid w-full text-left p-4 cursor-pointer transition-transform">
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-semibold truncate">{c.name}</span>
                            <span className="text-xs text-white/70 shrink-0">{c.source}</span>
                          </span>
                          <span className="block text-sm text-white/65 mt-0.5 truncate">{c.interest}</span>
                          <span className="block text-sm mt-3">{c.next}</span>
                          <span className={cn('mt-3 inline-flex items-center gap-1.5 text-xs font-medium', c.bot ? 'text-[var(--signal)]' : 'text-white')}>
                            {c.bot ? <Bot className="w-3.5 h-3.5" aria-hidden="true" /> : <UserRound className="w-3.5 h-3.5" aria-hidden="true" />}
                            {c.bot ? 'Responde el bot' : 'Necesita a una persona'}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        ) : (
          <TemplatesPanel templates={templates} onChange={(id, change) => setTemplates((all) => all.map((t) => (t.id === id ? { ...t, ...change } : t)))} />
        )}
      </Page>

      {open && (
        <ContactDrawer
          key={open.id}
          contact={open}
          onClose={close}
          onPhase={(phase) => patch(open.id, (c) => ({ ...c, phase }))}
          onBot={(on) => setBot(open.id, on)}
          onSend={(text) => patch(open.id, (c) => ({ ...c, next: 'Esperar su respuesta', messages: [...c.messages, { from: 'team', text }] }))}
        />
      )}
    </>
  );
}
