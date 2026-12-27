import { publishableMetric, RESULT_NOTE } from '@/lib/analisis/results';

/** Experiencia comercial. La cifra solo aparece cuando está verificada y con su contexto (src/lib/analisis/results.ts). */
export default function Results() {
  const metric = publishableMetric();
  return (
    <section className="g-section" aria-labelledby="experiencia-title">
      <div className={`g-wrap az-exp ${metric ? 'az-exp--metric' : ''}`}>
        <div className="az-exp__lead">
          <p className="az-tag">EXPERIENCIA EN HIGH TICKET</p>
          <h2 id="experiencia-title" className="az-exp__title">Trabajamos con empresas que venden servicios de <span className="text-[var(--lime)]">alto valor.</span></h2>
        </div>
        <p className="az-exp__text">Diseñamos estrategias de captación para empresas con procesos de venta consultiva, combinando publicidad, contenido audiovisual con IA y automatización comercial.</p>
        {metric && (
          <div className="az-metric">
            <div>
              <p className="az-metric__value">{metric.value}</p>
              <p className="az-metric__label">{metric.label}</p>
            </div>
            <div>
              <dl>
                {[['Sector', metric.sector], ['Periodo', metric.period], ['Qué contamos como lead', metric.leadDefinition], ['Campaña', metric.context]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
              <p className="az-metric__note">{RESULT_NOTE}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
