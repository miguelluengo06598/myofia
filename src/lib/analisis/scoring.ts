import { BUDGETS, TIMINGS, labelOf, type Answers, type BudgetId, type TimingId } from './questions';

/**
 * Puntuación comercial (0-100), orientativa y solo para el equipo. Se calcula en el servidor.
 * NO importar desde la landing: los pesos no deben llegar al navegador del visitante.
 * Los valores se cambian en Panel → Ajustes → Puntuación; estos son los de partida.
 */

export interface ScoringConfig {
  budget: Record<BudgetId, number>;
  timing: Record<TimingId, number>;
  needs: { one: number; two: number; three: number; advice: number };
  /** Desde qué puntuación es media y alta */
  levels: { medium: number; high: number };
}

export const DEFAULT_SCORING: ScoringConfig = {
  budget: { lt500: 5, '500-1000': 15, '1000-2000': 30, '2000-5000': 35, gt5000: 40, asesoria: 15 },
  timing: { ya: 30, mes: 25, trimestre: 15, explorando: 5 },
  needs: { one: 10, two: 20, three: 30, advice: 10 },
  levels: { medium: 45, high: 75 },
};

/** Máximo por bloque: juntos suman 100. */
export const SCORE_MAX = { budget: 40, timing: 30, needs: 30 } as const;

export type Priority = 'alta' | 'media' | 'baja';
export const PRIORITY_LABEL: Record<Priority, string> = { alta: 'Prioridad alta', media: 'Prioridad media', baja: 'Prioridad baja' };

export interface ScoreDetail {
  total: number;
  parts: { label: string; reason: string; points: number; max: number }[];
  levels: ScoringConfig['levels'];
}

const int = (v: unknown, min: number, max: number, fallback: number) => {
  const n = typeof v === 'number' ? Math.round(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Completa y limita una configuración guardada o recibida. */
export function normalizeScoring(raw: unknown): ScoringConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof ScoringConfig, Record<string, unknown>>>;
  const block = <T extends Record<string, number>>(key: keyof ScoringConfig, defaults: T, max: number): T =>
    Object.fromEntries(Object.entries(defaults).map(([k, d]) => [k, int(r[key]?.[k], 0, max, d)])) as T;
  const medium = int(r.levels?.medium, 1, 99, DEFAULT_SCORING.levels.medium);
  return {
    budget: block('budget', DEFAULT_SCORING.budget, SCORE_MAX.budget),
    timing: block('timing', DEFAULT_SCORING.timing, SCORE_MAX.timing),
    needs: block('needs', DEFAULT_SCORING.needs, SCORE_MAX.needs),
    levels: { medium, high: Math.max(medium + 1, int(r.levels?.high, 2, 100, DEFAULT_SCORING.levels.high)) },
  };
}

export function scoreAnswers(a: Answers, config: ScoringConfig = DEFAULT_SCORING): ScoreDetail {
  // "Necesito que me asesoréis" no cuenta como servicio: solo puntúa si es lo único que ha marcado
  const count = a.services.filter((s) => s !== 'asesoria').length;
  const needs = count >= 3 ? config.needs.three : count === 2 ? config.needs.two : count === 1 ? config.needs.one : a.services.length ? config.needs.advice : 0;
  const parts = [
    { label: 'Presupuesto', reason: labelOf(BUDGETS, a.budget), points: a.budget ? config.budget[a.budget] : 0, max: SCORE_MAX.budget },
    { label: 'Urgencia', reason: labelOf(TIMINGS, a.timing), points: a.timing ? config.timing[a.timing] : 0, max: SCORE_MAX.timing },
    { label: 'Necesidades', reason: count ? `${count} ${count === 1 ? 'servicio' : 'servicios'}` : 'Pide asesoramiento', points: needs, max: SCORE_MAX.needs },
  ];
  return { total: Math.min(100, parts.reduce((t, p) => t + p.points, 0)), parts, levels: config.levels };
}

export function priorityOf(score: number, levels: ScoringConfig['levels'] = DEFAULT_SCORING.levels): Priority {
  return score >= levels.high ? 'alta' : score >= levels.medium ? 'media' : 'baja';
}
