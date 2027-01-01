import { useSyncExternalStore } from 'react';
import { callDays, isFree, parseCall, type Call } from '@/lib/analisis/calls';
import { track } from '@/lib/analisis/track';

/** La hora elegida: una llamada, «libre» (que llame Myofia cuando pueda) o null si aún no se ha elegido. */
export type CallChoice = Call | 'libre' | null;
interface State { ready: boolean; choice: CallChoice; taken: string[] }

const STORE = 'analisis_llamada';
const BEFORE: State = { ready: false, choice: null, taken: [] };
let state = BEFORE;
let asked = false;
const watchers = new Set<() => void>();

const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  watchers.forEach((w) => w());
};

/** Lo comparten la portada y el formulario, y dura lo que la pestaña. */
export function chooseCall(choice: CallChoice): void {
  set({ choice });
  try {
    if (choice) sessionStorage.setItem(STORE, JSON.stringify(choice));
    else sessionStorage.removeItem(STORE);
  } catch { /* sin almacenamiento: sigue en memoria */ }
  if (choice) track('call_slot');
}

export async function refreshTaken(): Promise<void> {
  try {
    const res = await fetch('/api/public/analisis/agenda');
    const { taken } = await res.json();
    if (!Array.isArray(taken)) return;
    const lost = state.choice && state.choice !== 'libre' && !isFree(state.choice, callDays(new Date(), taken));
    set({ taken });
    if (lost) chooseCall(null);
  } catch { /* se comprueba otra vez al enviar */ }
}

function subscribe(w: () => void): () => void {
  watchers.add(w);
  if (!asked) {
    asked = true;
    let choice: CallChoice = null;
    try {
      const raw = JSON.parse(sessionStorage.getItem(STORE) || 'null');
      const call = parseCall(raw);
      choice = raw === 'libre' ? 'libre' : call && isFree(call, callDays()) ? call : null;
    } catch { /* nada guardado */ }
    queueMicrotask(() => set({ ready: true, choice }));
    void refreshTaken();
  }
  return () => { watchers.delete(w); };
}

export const useCall = (): State => useSyncExternalStore(subscribe, () => state, () => BEFORE);
