import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { madrid } from './calls';
import { LEAD_SOURCE } from './questions';

/** Horas ya pedidas de hoy en adelante («2027-01-05 10:00»). Descartar una solicitud libera la suya. null si no se puede saber. */
export async function takenCalls(): Promise<string[] | null> {
  const { data, error } = await supabaseAdmin
    .from('leads')
    .select('date:questionnaire->call->>date, time:questionnaire->call->>time')
    .eq('source', LEAD_SOURCE)
    .neq('status', 'lost')
    .gte('questionnaire->call->>date', madrid(new Date()).slice(0, 10))
    .limit(1000);
  if (error) {
    console.error('Llamadas: no se pudieron leer las horas pedidas:', error.message);
    return null;
  }
  return (data as unknown as { date: string; time: string }[]).map((r) => `${r.date} ${r.time}`);
}
