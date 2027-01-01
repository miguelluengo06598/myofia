'use client';

import { useId, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CALL, callDays, dayParts, type Call } from '@/lib/analisis/calls';
import { useCall } from './callStore';

const PAGE = 5;
const BLANK = Array.from({ length: PAGE }, (_, i) => i);

/** Calendario de llamadas: un toque en la hora la elige. Las horas salen al cargar, con el reloj de quien visita. */
export default function CallPicker({ onPick }: { onPick: (choice: Call | 'libre') => void }) {
  const { ready, choice, taken } = useCall();
  const days = useMemo(() => (ready ? callDays(new Date(), taken) : []), [ready, taken]);
  const [date, setDate] = useState('');
  const [turned, setTurned] = useState<number | null>(null);
  const id = useId();

  const current = choice && choice !== 'libre' ? choice : null;
  const day = days.find((d) => d.date === (date || current?.date)) ?? days[0];
  const page = turned ?? Math.max(0, Math.floor(days.findIndex((d) => d.date === day?.date) / PAGE));
  const pages = Math.ceil(days.length / PAGE);
  const shown = days.slice(page * PAGE, page * PAGE + PAGE);
  const from = shown[0] && dayParts(shown[0].date);
  const to = shown.length ? dayParts(shown[shown.length - 1].date) : null;
  const turn = (by: number) => { setTurned(page + by); setDate(days[(page + by) * PAGE].date); };

  return (
    <div className="az-cal" aria-busy={!ready}>
      <div className="az-cal__month">
        <p>{from && to ? (from.month === to.month ? from.month : `${from.month} y ${to.month}`) : ' '}</p>
        <button type="button" onClick={() => turn(-1)} disabled={page === 0} aria-label="Días anteriores"><ChevronLeft aria-hidden="true" /></button>
        <button type="button" onClick={() => turn(1)} disabled={page >= pages - 1} aria-label="Días siguientes"><ChevronRight aria-hidden="true" /></button>
      </div>
      <div className="az-cal__days" role="group" aria-label="Día de la llamada">
        {ready
          ? shown.map((d) => {
            const p = dayParts(d.date);
            return <button key={d.date} type="button" aria-pressed={d === day} aria-label={`${p.name} ${p.day} de ${p.month}`} onClick={() => { setTurned(page); setDate(d.date); }}><span>{p.short}</span><b>{p.day}</b></button>;
          })
          : BLANK.map((i) => <i key={i} />)}
      </div>
      <div className="az-cal__times" role="group" aria-labelledby={id}>
        {day
          ? day.slots.map((s) => {
            const p = dayParts(day.date);
            const on = current?.date === day.date && current.time === s.time;
            return <button key={s.time} type="button" disabled={!s.free} aria-pressed={on} aria-label={`${p.name} ${p.day} a las ${s.time}${s.free ? '' : ', no disponible'}`} onClick={() => onPick({ date: day.date, time: s.time })}>{s.time}</button>;
          })
          : CALL.times.map((t) => <i key={t} />)}
      </div>
      <p id={id} className="az-cal__note">Hora peninsular. Duración: {CALL.minutes} minutos.</p>
      <button type="button" className="az-cal__any" onClick={() => onPick('libre')}>Prefiero que me llaméis vosotros</button>
    </div>
  );
}
