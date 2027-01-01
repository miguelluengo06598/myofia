'use client';

import { CALL } from '@/lib/analisis/calls';
import CallPicker from './CallPicker';
import { chooseCall } from './callStore';
import { goToForm } from './goToForm';

/** Portada: el calendario a todo el ancho. Tocar una hora lleva a las preguntas con ella ya puesta. */
export default function HeroBooking() {
  return (
    <div className="az-book">
      <div className="az-book__text">
        <h2 className="az-plan__title">Elige cuándo hablamos</h2>
        <p>{CALL.minutes} minutos, gratis. Nos cuentas tu caso y te decimos por dónde empezaríamos.</p>
      </div>
      <CallPicker onPick={(c) => { chooseCall(c); goToForm(false); }} />
    </div>
  );
}
