import type { ServiceId } from '@/lib/analisis/questions';

/** Puente hacia el cuestionario: marca servicios sin tocar lo ya contestado. Vive en memoria, no se guarda ni se envía. */
let receive: ((services: ServiceId[]) => void) | null = null;

export function onPrefill(fn: (services: ServiceId[]) => void): () => void {
  receive = fn;
  return () => { if (receive === fn) receive = null; };
}

export const prefillForm = (services: ServiceId[]) => receive?.(services);
