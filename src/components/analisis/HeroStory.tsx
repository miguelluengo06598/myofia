import { CalendarCheck2, UserPlus } from 'lucide-react';
import AdClip from './AdClip';

/** Portada: un anuncio nuestro y lo que pasa después. Las tarjetas entran una vez, en orden, y se quedan (CSS, `az-hook`). */
export default function HeroStory() {
  return (
    <div className="az-hook">
      <div className="az-plan__screen az-hook__phone"><AdClip ad="clinica" first /></div>
      <ol className="az-hook__story" aria-label="Ejemplo: lo que pasa después del anuncio de una clínica">
        <li className="az-hook__lead"><UserPlus aria-hidden="true" /><p><b>Lucía pide información</b><span>Ejemplo de una clínica</span></p></li>
        <li className="az-hook__bot">Hola, Lucía. ¿Te viene bien el jueves a las 17:00?</li>
        <li className="az-hook__yes">Sí, perfecto</li>
        <li className="az-hook__date"><CalendarCheck2 aria-hidden="true" /><p><b>Cita reservada</b><span>Jueves, 17:00</span></p></li>
      </ol>
    </div>
  );
}
