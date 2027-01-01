'use client';

import AdClip from './AdClip';
import CallPicker from './CallPicker';
import { chooseCall } from './callStore';
import { goToForm } from './goToForm';

/** Portada: un anuncio nuestro en marcha y, al lado, el calendario. Tocar una hora lleva a las preguntas con ella ya puesta. */
export default function HeroBooking() {
  return (
    <div className="az-plan az-book">
      <div className="az-plan__screen az-book__screen"><AdClip ad="clinica" first wide /></div>
      <div className="az-book__body">
        <h2 className="az-plan__title">Elige cuándo hablamos</h2>
        <CallPicker onPick={(c) => { chooseCall(c); goToForm(false); }} />
      </div>
    </div>
  );
}
