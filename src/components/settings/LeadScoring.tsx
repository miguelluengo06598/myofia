'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthContext';
import { Notice, Skeleton, type Msg } from '@/components/portal/ui';
import { BUDGETS, TIMINGS } from '@/lib/analisis/questions';
import { DEFAULT_SCORING, SCORE_MAX, type ScoringConfig } from '@/lib/analisis/scoring';

const BLOCKS = [
  { key: 'budget', title: 'Presupuesto mensual', max: SCORE_MAX.budget, items: BUDGETS },
  { key: 'timing', title: 'Cuándo quiere empezar', max: SCORE_MAX.timing, items: TIMINGS },
  { key: 'needs', title: 'Qué necesita', max: SCORE_MAX.needs, items: [{ id: 'one', label: 'Un servicio' }, { id: 'two', label: 'Dos servicios' }, { id: 'three', label: 'Tres o más' }, { id: 'advice', label: 'Solo pide asesoramiento' }] },
  { key: 'levels', title: 'Desde qué puntuación', max: 100, items: [{ id: 'medium', label: 'Prioridad media' }, { id: 'high', label: 'Prioridad alta' }] },
] as const;

/** Reglas de la puntuación comercial de /analisis. */
export function LeadScoring() {
  const { session } = useAuth();
  const token = session?.access_token;
  const [config, setConfig] = useState<ScoringConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  useEffect(() => {
    if (!token) return;
    fetch('/api/leads/scoring', { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => { if (!r.ok) throw new Error(); setConfig((await r.json()).scoring); })
      .catch(() => setMsg({ ok: false, text: 'No se pudieron cargar las reglas. Recarga la página.' }));
  }, [token]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    if (config.levels.high <= config.levels.medium) return setMsg({ ok: false, text: 'La prioridad alta tiene que empezar por encima de la media.' });
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch('/api/leads/scoring', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ scoring: config }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      setConfig(data.scoring);
      setMsg({ ok: true, text: 'Guardado. Se aplica a las solicitudes nuevas.' });
    } catch (err) {
      setMsg({ ok: false, text: (err instanceof Error && err.message) || 'No se pudo guardar. Inténtalo de nuevo.' });
    } finally {
      setSaving(false);
    }
  };

  if (!config) return msg ? <Notice msg={msg} /> : <Skeleton className="h-64" />;

  return (
    <form onSubmit={save} className="space-y-7">
      {BLOCKS.map((b) => (
        <fieldset key={b.key}>
          <legend className="pn-title mb-2">{b.title} <span className="font-normal text-white/70">{b.key === 'levels' ? '' : `· hasta ${b.max}`}</span></legend>
          <div className="divide-y divide-white/10 border-y border-white/10">
            {b.items.map((item) => (
              <label key={item.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                {item.label}
                <input
                  type="number" min={b.key === 'levels' ? 1 : 0} max={b.max} step={1} required inputMode="numeric" className="pn-field w-24! shrink-0"
                  value={Number.isNaN((config[b.key] as Record<string, number>)[item.id]) ? '' : (config[b.key] as Record<string, number>)[item.id]}
                  onChange={(e) => setConfig({ ...config, [b.key]: { ...config[b.key], [item.id]: e.target.valueAsNumber } })}
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="pn-btn portal-cta" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" className="pn-btn" onClick={() => setConfig(DEFAULT_SCORING)}>Poner los valores iniciales</button>
        <Notice msg={msg} />
      </div>
    </form>
  );
}
