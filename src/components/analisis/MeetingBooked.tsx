'use client';

import { useEffect, useState } from 'react';
import { metaConversion, track } from '@/lib/analisis/track';

/**
 * Reunión reservada de verdad (no solo clic): la herramienta de reservas devuelve aquí al terminar,
 * a /analisis?reunion=confirmada. Se cuenta una vez y se limpia la dirección.
 */
export default function MeetingBooked() {
  const [booked, setBooked] = useState(false);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('reunion') !== 'confirmada') return;
    url.searchParams.delete('reunion');
    window.history.replaceState(window.history.state, '', url.pathname + url.search);
    setBooked(true);
    try {
      if (sessionStorage.getItem('analisis_reunion')) return;
      sessionStorage.setItem('analisis_reunion', '1');
    } catch { /* sin almacenamiento */ }
    track('meeting_booked');
    metaConversion('Schedule', new Date().toISOString().slice(0, 10));
  }, []);
  return booked ? <p role="status" className="az-booked">Tu reunión está reservada. Te hemos enviado los detalles por correo.</p> : null;
}
