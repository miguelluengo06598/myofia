import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { DEFAULT_SCORING, normalizeScoring, type ScoringConfig } from './scoring';
import type { FunnelEvent } from './funnel';

/** Pesos vigentes. Si no se han cambiado (o no se pueden leer), los de partida: una solicitud nunca se pierde por esto. */
export async function getScoring(ownerId: string): Promise<ScoringConfig> {
  const { data, error } = await supabaseAdmin.from('lead_settings').select('scoring').eq('owner_id', ownerId).maybeSingle();
  return error || !data ? DEFAULT_SCORING : normalizeScoring(data.scoring);
}

/** Suma uno al embudo del día. Nunca lanza. */
export async function countFunnel(event: FunnelEvent, o: { step?: number; campaign?: string; ms?: number } = {}): Promise<void> {
  try {
    const { error } = await supabaseAdmin.rpc('bump_funnel', { p_event: event, p_step: o.step ?? 0, p_campaign: (o.campaign ?? '').slice(0, 80), p_ms: o.ms ?? 0 });
    if (error) console.error('Embudo:', error.message);
  } catch {
    /* medir no puede estropear la visita */
  }
}
