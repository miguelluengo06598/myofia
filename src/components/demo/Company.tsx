'use client';

import { useState } from 'react';
import { ArrowRight, Bot, ChevronDown } from 'lucide-react';
import { assistantOf, DAYS, defaultsFor, EXAMPLE, FIELD_MAX, GOALS, greeting, initials, normalizeDemo, PERSONALITIES, type DemoConfig } from '@/lib/demo/config';
import { DEMO_SECTORS, sectorOf, type DemoSectorId } from '@/lib/demo/sectors';
import { Heading } from './ui';

const HOURS = Array.from({ length: 18 }, (_, i) => i + 7);

/** Fase 1. Lo que se escribe se ve al momento a la derecha; no se llama a ninguna API. */
export default function Company({ initial, focus, onCreate }: { initial: DemoConfig; focus: boolean; onCreate: (c: DemoConfig, example: boolean) => void }) {
  const [c, setC] = useState(initial);
  const [error, setError] = useState('');
  const s = sectorOf(c.sector);
  const set = <K extends keyof DemoConfig>(k: K, v: DemoConfig[K]) => setC((p) => ({ ...p, [k]: v }));
  // El horario y el objetivo de partida dependen del sector; lo escrito se conserva
  const setSector = (id: DemoSectorId) => setC((p) => { const d = defaultsFor(id); return { ...p, sector: id, days: d.days, open: d.open, close: d.close, goal: d.goal }; });

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (c.company.trim().length < 2) { setError('Escribe el nombre de tu empresa o prueba con la de ejemplo'); document.getElementById('dm-company')?.focus(); return; }
    onCreate(normalizeDemo(c), false);
  };

  const text = (k: 'service' | 'assistant' | 'extras', label: string, placeholder: string) => (
    <div>
      <label htmlFor={`dm-${k}`} className="g-label">{label}</label>
      <input id={`dm-${k}`} className="g-field" maxLength={FIELD_MAX[k]} placeholder={placeholder} autoComplete="off" value={c[k]} onChange={(e) => set(k, e.target.value)} />
    </div>
  );
  const chips = <K extends 'personality' | 'goal'>(k: K, label: string, options: readonly { id: string; label: string }[]) => (
    <fieldset>
      <legend className="g-label">{label}</legend>
      <div className="dm-chips">{options.map((o) => <label key={o.id} className="dm-chip"><input type="radio" name={`dm-${k}`} checked={c[k] === o.id} onChange={() => set(k, o.id as DemoConfig[K])} /><span>{o.label}</span></label>)}</div>
    </fieldset>
  );
  const preview = normalizeDemo(c);

  return (
    <div className="dm-split">
      <div className="dm-copy">
        <Heading title="Imagina que MYOFIA ya trabaja para ti." text="Cuéntanos cómo es tu negocio y descubre cómo funcionaría tu sistema de captación." focus={focus} />
        <form id="dm-config" className="dm-form" onSubmit={create} noValidate>
          <div className="dm-pair">
            <div>
              <label htmlFor="dm-company" className="g-label">Nombre de la empresa</label>
              <input
                id="dm-company" className="g-field" maxLength={FIELD_MAX.company} placeholder={s.company} autoComplete="organization" required value={c.company}
                onChange={(e) => { set('company', e.target.value); setError(''); }} aria-invalid={!!error} aria-describedby={error ? 'dm-company-error' : undefined}
              />
              {error && <p id="dm-company-error" role="alert" className="az-error">{error}</p>}
            </div>
            <div>
              <label htmlFor="dm-sector" className="g-label">Sector</label>
              <select id="dm-sector" className="g-field" value={c.sector} onChange={(e) => setSector(e.target.value as DemoSectorId)}>{DEMO_SECTORS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
            </div>
          </div>
          <div className="dm-pair">
            {text('service', 'Servicio principal', s.service)}
            {text('assistant', 'Nombre del asistente', 'Laura')}
          </div>
          <details className="dm-more">
            <summary>Ajustar horario, servicios y tono <ChevronDown aria-hidden="true" /></summary>
            <div className="dm-form">
              <div className="dm-hours">
                <div><label htmlFor="dm-days" className="g-label">Días</label><select id="dm-days" className="g-field" value={c.days} onChange={(e) => set('days', e.target.value as DemoConfig['days'])}>{DAYS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</select></div>
                <div><label htmlFor="dm-open" className="g-label">Abre</label><select id="dm-open" className="g-field" value={c.open} onChange={(e) => { const v = Number(e.target.value); setC((p) => ({ ...p, open: v, close: Math.max(p.close, v + 3) })); }}>{HOURS.filter((h) => h <= 21).map((h) => <option key={h} value={h}>{h}:00</option>)}</select></div>
                <div><label htmlFor="dm-close" className="g-label">Cierra</label><select id="dm-close" className="g-field" value={c.close} onChange={(e) => set('close', Number(e.target.value))}>{HOURS.filter((h) => h >= c.open + 3).map((h) => <option key={h} value={h}>{h}:00</option>)}</select></div>
              </div>
              {text('extras', 'Otros servicios, separados por comas', s.extras)}
              {chips('personality', 'Tono del asistente', PERSONALITIES)}
              {chips('goal', 'Objetivo', GOALS)}
            </div>
          </details>
          <div className="dm-actions">
            <button type="submit" className="btn-main">Crear mi demostración <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" /></button>
            <button type="button" className="btn-glass" onClick={() => onCreate(EXAMPLE, true)}>Probar con una empresa de ejemplo</button>
          </div>
        </form>
      </div>

      {/* Vista previa: la empresa del visitante cobra forma mientras escribe */}
      <div className="dm-view dm-preview" aria-hidden="true">
        <div className="dm-sign">
          <span className="dm-sign__mark">{initials(preview.company || s.company)}</span>
          <p className="dm-sign__name" data-empty={!preview.company}>{preview.company || s.company}</p>
          <p className="dm-small">{s.label}</p>
        </div>
        <div className="dm-preview__chat">
          <p className="dm-who"><span className="dm-avatar"><Bot /></span>{assistantOf(preview)}</p>
          <p className="az-msg">{greeting({ ...preview, company: preview.company || s.company })}</p>
        </div>
      </div>
    </div>
  );
}
