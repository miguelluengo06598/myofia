import type { SectorId, ServiceId } from '@/lib/analisis/questions';

/**
 * Puente entre el cuestionario y el asistente de prueba. Vive en memoria: nada de esto se guarda ni se envía.
 */
export interface Known { sector: SectorId | null; company: string }
export interface Prefill { sector: SectorId; company: string; services: ServiceId[]; comments: string }

let known: Known = { sector: null, company: '' };
const readers = new Set<(k: Known) => void>();
let receive: ((p: Prefill) => void) | null = null;

export function shareKnown(k: Known) {
  if (k.sector === known.sector && k.company === known.company) return;
  known = k;
  readers.forEach((r) => r(k));
}

export function onKnown(read: (k: Known) => void): () => void {
  readers.add(read);
  read(known);
  return () => { readers.delete(read); };
}

export function onPrefill(fn: (p: Prefill) => void): () => void {
  receive = fn;
  return () => { if (receive === fn) receive = null; };
}

export const prefillForm = (p: Prefill) => receive?.(p);
