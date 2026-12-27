/**
 * Resultado destacado de /analisis (sección «Experiencia en high ticket»).
 * La cifra NO se publica hasta que `verified` sea true y estén los cuatro datos de contexto: mientras falte
 * algo, la web enseña solo el bloque de especialización. No rellenes esto con estimaciones: guarda antes el
 * informe de la plataforma que lo respalda.
 */
export interface ResultMetric {
  verified: boolean;
  value: string;
  label: string;
  /** Sector de las campañas medidas */
  sector: string;
  /** Periodo exacto, por ejemplo «marzo a mayo de 2026» */
  period: string;
  /** Qué se contó como lead */
  leadDefinition: string;
  /** Plataforma, inversión y tipo de campaña */
  context: string;
}

export const RESULT_METRIC: ResultMetric = {
  verified: false,
  value: '< 14 €',
  label: 'Coste por lead en campañas seleccionadas.',
  sector: '',
  period: '',
  leadDefinition: '',
  context: '',
};

export const RESULT_NOTE = 'Resultados de campañas concretas. El coste por lead puede variar según el sector, la inversión y la estrategia.';

/** La métrica solo si se puede enseñar; si no, null. */
export function publishableMetric(m: ResultMetric = RESULT_METRIC): ResultMetric | null {
  const complete = [m.value, m.label, m.sector, m.period, m.leadDefinition, m.context].every((v) => v.trim().length > 0);
  return m.verified === true && complete ? m : null;
}
