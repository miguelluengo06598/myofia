'use client';

import { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import type { Lead } from '@/app/portal/leads/context';

/** Descarga la solicitud en PDF. El generador solo se carga al pulsar. */
export default function LeadPdfButton({ lead, compact }: { lead: Lead; compact?: boolean }) {
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle');
  const download = async () => {
    setState('busy');
    try {
      const { downloadLeadPdf } = await import('@/lib/leadPdf');
      await downloadLeadPdf(lead);
      setState('idle');
    } catch {
      setState('error');
    }
  };
  const Icon = state === 'busy' ? Loader2 : FileDown;
  const icon = <Icon className={`w-4 h-4${state === 'busy' ? ' animate-spin' : ''}`} aria-hidden="true" />;
  if (compact) {
    const label = state === 'error' ? 'No se pudo crear el PDF. Reintentar' : `Descargar PDF de ${lead.name}`;
    return <button type="button" onClick={download} disabled={state === 'busy'} aria-label={label} title={state === 'error' ? label : 'Descargar PDF'} className={`pn-icon-btn${state === 'error' ? ' text-red-400' : ''}`}>{icon}</button>;
  }
  return (
    <div>
      <button type="button" onClick={download} disabled={state === 'busy'} className="pn-btn w-full">{icon}{state === 'busy' ? 'Creando PDF…' : 'Descargar PDF'}</button>
      {state === 'error' && <p role="alert" className="mt-2 text-sm text-red-400">No se pudo crear el PDF. Inténtalo de nuevo.</p>}
    </div>
  );
}
