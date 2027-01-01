'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChartNoAxesColumn } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { useLeadsContext } from '@/app/portal/leads/context';
import { leadScore } from '@/components/portal/LeadAnalysis';
import { EmptyState, Page, Panel, Skeleton } from '@/components/portal/ui';
import DemoSwitch from '@/components/portal/DemoSwitch';
import { LEAD_SOURCES } from '@/lib/analisis/questions';
import { priorityOf } from '@/lib/analisis/scoring';
import type { FunnelSummary } from '@/lib/analisis/funnel';

const RANGES = [7, 30, 90];
const pct = (a: number, b: number) => (b ? `${Math.round((Math.min(a, b) / b) * 100)} %` : '—');
const time = (s: number | null) => (s === null ? '—' : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`);

/** Embudo de /analisis y qué campañas traen buenas oportunidades. */
export default function AnalisisStatsPage() {
  const { session } = useAuth();
  const { leads } = useLeadsContext();
  const token = session?.access_token;
  const [days, setDays] = useState(30);
  const [data, setData] = useState<{ since: string; summary: FunnelSummary; visits: Record<string, number> } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    let current = true;
    setError('');
    fetch(`/api/leads/funnel?days=${days}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error); if (current) setData(d); })
      .catch((e) => { if (current) setError(e.message || 'No se pudo cargar'); });
    return () => { current = false; };
  }, [token, days]);

  const campaigns = useMemo(() => {
    const map = new Map<string, { visits: number; leads: number; high: number; won: number }>();
    const row = (name: string) => { if (!map.has(name)) map.set(name, { visits: 0, leads: 0, high: 0, won: 0 }); return map.get(name)!; };
    if (!data) return [];
    Object.entries(data.visits).forEach(([name, n]) => { row(name).visits += n; });
    leads.filter((l) => LEAD_SOURCES.includes(l.source) && l.created_at.slice(0, 10) >= data.since).forEach((l) => {
      const r = row((l.attribution?.utm_campaign || '').slice(0, 80));
      const score = leadScore(l);
      r.leads += 1;
      if (score !== null && priorityOf(score, l.score_detail?.levels) === 'alta') r.high += 1;
      if (l.status === 'won') r.won += 1;
    });
    return [...map.entries()].sort((a, b) => b[1].leads - a[1].leads || b[1].visits - a[1].visits).slice(0, 50);
  }, [data, leads]);

  const s = data?.summary;
  return (
    <Page
      title="Landing de análisis"
      subtitle="Cuánta gente entra, dónde lo deja y qué campañas funcionan"
      actions={<div className="flex gap-1" role="group" aria-label="Periodo">{RANGES.map((d) => <button key={d} onClick={() => setDays(d)} aria-pressed={days === d} className="pn-chip">{d} días</button>)}</div>}
    >
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {!s && !error && <><Skeleton className="h-24" /><Skeleton className="h-72" /></>}
      {s && s.views === 0 && s.leads === 0 && (
        <EmptyState icon={<ChartNoAxesColumn className="w-6 h-6" />} title="Sin visitas en este periodo" text="Cuando alguien entre en /analisis, verás aquí cuántos empiezan, en qué pregunta lo dejan y cuántos envían sus datos." />
      )}
      {s && (s.views > 0 || s.leads > 0) && (
        <>
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ['Visitas', String(s.views), ''],
              ['Empiezan', pct(s.starts, s.views), `${s.starts} de ${s.views} visitas`],
              ['Envían sus datos', pct(s.leads, s.views), `${s.leads} solicitudes`],
              ['Tiempo medio', time(s.avgSeconds), 'desde la primera respuesta'],
            ].map(([label, value, note]) => (
              <div key={label} className="card-liquid p-4"><dt className="text-sm text-white/70">{label}</dt><dd className="mt-1"><span className="text-2xl font-semibold tabular-nums">{value}</span>{note && <span className="block text-[13px] text-white/70 mt-0.5">{note}</span>}</dd></div>
            ))}
          </dl>

          <Panel title="Pregunta a pregunta" text="De quienes ven cada paso, cuántos lo completan.">
            <ol className="space-y-4">
              {s.steps.map((st, i) => (
                <li key={st.name} className="text-sm">
                  <div className="flex justify-between gap-3"><span>{i + 1}. {st.name}</span><span className="tabular-nums text-white/70">{st.done} de {st.views} · <span className="text-white">{pct(st.done, st.views)}</span></span></div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-[var(--signal)]" style={{ width: st.views ? `${Math.min(100, (st.done / st.views) * 100)}%` : 0 }} /></div>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel title="Campañas" text="Se reconocen por el parámetro utm_campaign del enlace del anuncio.">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[520px]">
                <thead><tr className="text-left text-white/70 border-b border-white/10">{['Campaña', 'Visitas', 'Solicitudes', 'Prioridad alta', 'Ganadas'].map((h, i) => <th key={h} scope="col" className={`py-2 font-medium ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
                <tbody>
                  {campaigns.map(([name, r]) => (
                    <tr key={name || '-'} className="border-b border-white/10 last:border-0">
                      <th scope="row" className="py-2.5 pr-3 font-medium text-left break-all">{name || 'Sin campaña'}</th>
                      {[r.visits, r.leads, r.high, r.won].map((n, i) => <td key={i} className="py-2.5 text-right tabular-nums">{n}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
      {s && s.demo[0].hits > 0 && (
        <Panel title="Demo interactiva" text="Cuántas visitas de /demo llegan a cada punto. El contacto y la cita de la demo son ficticios y no cuentan como solicitudes.">
          <ol className="space-y-3 text-sm">
            {s.demo.map((d) => (
              <li key={d.label}>
                <div className="flex justify-between gap-3"><span>{d.label}</span><span className="tabular-nums text-white/70">{d.hits} · <span className="text-white">{pct(d.hits, s.demo[0].hits)}</span></span></div>
                <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-[var(--signal)]" style={{ width: `${Math.min(100, (d.hits / s.demo[0].hits) * 100)}%` }} /></div>
              </li>
            ))}
          </ol>
        </Panel>
      )}
      <DemoSwitch />
      {s && s.callSlots > 0 && <p className="text-sm text-white/70">{s.callSlots} visitas eligen una hora de llamada · {s.calls} la piden de verdad</p>}
      {s && (s.videos > 0 || s.demoCtas > 0) && <p className="text-sm text-white/70">{s.videos} visitas abren algún vídeo · {s.demoCtas} piden el análisis desde la demostración del proceso</p>}
      <p className="text-[13px] text-white/70 max-w-2xl">Son recuentos anónimos por día. No se guarda quién es cada visita ni lo que contesta si no llega a enviar el formulario.</p>
    </Page>
  );
}
