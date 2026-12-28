'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthContext';
import { Panel } from '@/components/portal/ui';

interface State { enabled: boolean; ready: boolean; model: string; calls: number; day: { spent: number; limit: number }; month: { spent: number; limit: number } }
const usd = (n: number) => `${n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} $`;

/** Interruptor de emergencia y gasto del asistente IA de /demo. */
export default function DemoSwitch() {
  const { session } = useAuth();
  const token = session?.access_token;
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const call = async (init: RequestInit = {}) => {
    setError('');
    try {
      const r = await fetch('/api/leads/demo', { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setState(d);
    } catch (e) { setError((e as Error).message || 'No se pudo cargar'); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (token) void call(); }, [token]);

  const toggle = async () => {
    if (!state) return;
    setSaving(true);
    await call({ method: 'PUT', body: JSON.stringify({ enabled: !state.enabled }) });
    setSaving(false);
  };

  return (
    <Panel title="Asistente IA de la demo" text="Al apagarlo, /demo deja de llamar a Claude desde el siguiente mensaje y contesta con respuestas predefinidas, sin coste.">
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {state && (
        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" role="switch" aria-checked={state.enabled} disabled={saving} onClick={toggle} className={`pn-chip ${state.enabled ? 'border-[var(--signal)]!' : ''}`}>{state.enabled ? 'Encendido' : 'Apagado'}</button>
            <span className="text-white/70">{state.ready ? `${state.model} · ${state.calls} mensajes este mes` : 'Faltan claves en Vercel: aunque lo enciendas, no se llamará a Claude.'}</span>
          </div>
          {([['Hoy', state.day], ['Este mes', state.month]] as const).map(([label, b]) => (
            <div key={label}>
              <div className="flex justify-between gap-3"><span>{label}</span><span className="tabular-nums text-white/70">{usd(b.spent)} de {usd(b.limit)}</span></div>
              <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-[var(--signal)]" style={{ width: `${b.limit ? Math.min(100, (b.spent / b.limit) * 100) : 0}%` }} /></div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
