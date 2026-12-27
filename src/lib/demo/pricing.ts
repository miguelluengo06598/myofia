/**
 * Coste de la demo en nanodólares (1 USD = 1e9), con enteros. Un token a 1 USD por millón son 1.000 nanodólares.
 * Solo valen los modelos de esta tabla: con cualquier otro la IA queda desactivada, porque no se podría calcular
 * cuánto reservar. Precios: https://platform.claude.com/docs/en/about-claude/pricing
 */
export const MODELS: Record<string, { input: number; output: number }> = {
  'claude-haiku-5-5': { input: 100, output: 500 }, // 0,10 $ y 0,50 $ por millón (hasta 100.000 tokens de entrada)
};
export const DEFAULT_MODEL = 'claude-haiku-5-5';
export const MAX_OUTPUT_TOKENS = 150;
/** Techo de entrada: una petición que pudiera superarlo no se envía. */
export const MAX_INPUT_TOKENS = 9_000;
/** Marcas de turno y otros tokens que añade la API y no están en el texto */
const OVERHEAD_TOKENS = 400;

const USD = 1_000_000_000;
export const usdToNano = (usd: number) => Math.floor(usd * USD);
export const nanoToUsd = (nano: number) => nano / USD;

/** Nunca se queda corto: ningún token ocupa menos de un byte, así que los bytes del texto son un techo. */
export const maxInputTokens = (texts: string[]) => texts.reduce((t, s) => t + new TextEncoder().encode(s).length, OVERHEAD_TOKENS);

export function maxCost(model: string, inputTokens: number): number | null {
  const p = MODELS[model];
  return p && inputTokens <= MAX_INPUT_TOKENS ? inputTokens * p.input + MAX_OUTPUT_TOKENS * p.output : null;
}

interface Usage { input_tokens?: number | null; output_tokens?: number | null; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null }

/** Coste real según lo que declara la API. La caché no se usa; si apareciera, se cuenta al precio más caro (2x). */
export function realCost(model: string, u: Usage): number | null {
  const p = MODELS[model];
  if (!p || typeof u?.input_tokens !== 'number' || typeof u.output_tokens !== 'number') return null;
  return (u.input_tokens + 2 * (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0)) * p.input + u.output_tokens * p.output;
}

/** Límite en USD desde el entorno. Vacío o mal escrito: el de partida. Nunca negativo. */
export function budgetNano(raw: string | undefined, fallbackUsd: number): number {
  const n = raw?.trim() ? Number(raw.replace(',', '.')) : NaN;
  return usdToNano(Number.isFinite(n) && n >= 0 ? n : fallbackUsd);
}
