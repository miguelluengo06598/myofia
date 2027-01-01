'use client';

import { useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Loader2 } from 'lucide-react';

const inputClass = 'g-field';
const labelClass = 'g-label';

const PERKS = ['Revisamos tus anuncios y cómo atiendes los contactos', 'Te decimos qué automatizaríamos primero', 'Sin tarjeta y sin compromiso'];

const BUDGETS = ['Todavía no invertimos', 'Menos de 500 €', 'De 500 a 1.500 €', 'De 1.500 a 5.000 €', 'Más de 5.000 €', 'Prefiero comentarlo']
const GOALS = ['Conseguir contactos o reservas', 'Vender más online', 'Dar a conocer la marca', 'Mejorar campañas que ya tenemos', 'Automatizar el seguimiento'];

const CONTACTS = ['En WhatsApp o en el móvil', 'En una hoja de cálculo', 'En un CRM', 'En varios sitios', 'En ninguno'];

/** Solicitud de análisis gratuito para empresas: llega como propuesta al panel (Leads) con el motivo en el mensaje. */
export default function FreeTrial() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) || '').trim();
    setStatus('sending');
    setError('');
    const message = [
      'SOLICITUD DE ANÁLISIS GRATUITO',
      `Sector: ${get('sector')}`,
      `Objetivo: ${get('goal')}`,
      `Inversión mensual en anuncios: ${get('budget')}`,
      `Dónde lleva los contactos: ${get('contacts')}`,
      `Web o redes: ${get('site') || '—'}`,
      `Detalles: ${get('details') || '—'}`,
    ].join('\n');
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'proposal',
          name: get('name'),
          email: get('email'),
          phone: get('phone'),
          company: get('company'),
          message,
          website: get('hp'),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'No se pudo enviar. Inténtalo de nuevo.');
      setStatus('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar. Inténtalo de nuevo.');
      setStatus('idle');
    }
  }

  return (
    <section id="analisis" className="g-section">
      <div className="g-wrap">
        <div className="glass overflow-hidden grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className="bg-[var(--lime)] text-[#0c1208] p-6 sm:p-9 lg:p-11">
            <h2 className="g-title">Tu análisis, gratis</h2>
            <p className="mt-4 max-w-md leading-relaxed">
              Miramos qué pasa hoy desde que alguien ve tu anuncio hasta que compra, y te contamos qué sistema montaríamos.
            </p>
            <ul className="mt-8 space-y-3">
              {PERKS.map((p) => (
                <li key={p} className="flex items-start gap-3 font-medium">
                  <Check className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative min-w-0 p-6 sm:p-9 lg:p-11">
          {status === 'done' ? (
            <div role="status" className="py-12 text-center">
              <CheckCircle2 className="w-12 h-12 mx-auto text-[var(--accent)]" aria-hidden="true" />
              <h3 className="text-2xl font-semibold mt-5">Solicitud enviada</h3>
              <p className="g-soft mt-3 max-w-sm mx-auto">
                Hemos recibido tu petición. Te escribimos en menos de 24 h laborables para empezar con tu análisis.
              </p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-5" aria-label="Solicitar análisis gratuito">
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="trial-company" className={labelClass}>Empresa</label>
                  <input id="trial-company" name="company" required autoComplete="organization" className={inputClass} placeholder="Nombre de tu empresa…" />
                </div>
                <div>
                  <label htmlFor="trial-name" className={labelClass}>Tu nombre</label>
                  <input id="trial-name" name="name" required autoComplete="name" className={inputClass} placeholder="Cómo te llamas…" />
                </div>
                <div>
                  <label htmlFor="trial-email" className={labelClass}>Email</label>
                  <input id="trial-email" name="email" type="email" required autoComplete="email" spellCheck={false} className={inputClass} placeholder="tu@empresa.com" />
                </div>
                <div>
                  <label htmlFor="trial-phone" className={labelClass}>Teléfono (opcional)</label>
                  <input id="trial-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" className={inputClass} placeholder="+34 600 000 000" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="trial-sector" className={labelClass}>Sector</label>
                  <input id="trial-sector" name="sector" required maxLength={120} className={inputClass} placeholder="Restauración, clínica, tienda…" />
                </div>
                <div>
                  <label htmlFor="trial-site" className={labelClass}>Web o redes (opcional)</label>
                  <input id="trial-site" name="site" maxLength={300} spellCheck={false} autoCapitalize="none" className={inputClass} placeholder="tuempresa.com o @tuempresa" />
                </div>
                <div>
                  <label htmlFor="trial-goal" className={labelClass}>Objetivo principal</label>
                  <select id="trial-goal" name="goal" required defaultValue="" className={inputClass}>
                    <option value="" disabled>Elige uno</option>
                    {GOALS.map((g) => <option key={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="trial-budget" className={labelClass}>Inversión mensual en anuncios</label>
                  <select id="trial-budget" name="budget" required defaultValue="" className={inputClass}>
                    <option value="" disabled>Elige una</option>
                    {BUDGETS.map((b) => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="trial-contacts" className={labelClass}>¿Dónde llevas hoy tus contactos?</label>
                  <select id="trial-contacts" name="contacts" required defaultValue="" className={inputClass}>
                    <option value="" disabled>Elige uno</option>
                    {CONTACTS.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="trial-details" className={labelClass}>¿Algo más que debamos saber? (opcional)</label>
                <textarea id="trial-details" name="details" rows={2} maxLength={2000} className={`${inputClass} resize-none`} placeholder="Qué vendes, qué has probado ya…" />
              </div>
              {/* Señuelo para bots: las personas no lo ven */}
              <input name="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
              {error && <p role="alert" className="text-sm text-[var(--bad)]">{error}</p>}
              <button type="submit" disabled={status === 'sending'} className="btn-main w-full sm:w-fit">
                {status === 'sending' ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : null}
                Quiero mi análisis gratis
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <p className="text-sm g-soft">Usaremos tus datos solo para contactarte.</p>
            </form>
          )}
          </div>
        </div>
      </div>
    </section>
  );
}
