'use client';

import { useMemo, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { nextDays } from '@/lib/demo/agenda';
import { companyOf, extrasOf, LEAD_NAME, serviceOf, type DemoConfig } from '@/lib/demo/config';
import type { Facts } from '@/lib/demo/rules';
import { sectorOf } from '@/lib/demo/sectors';
import type { Booking } from './state';
import { Heading, LeadCard, useReveal } from './ui';

/** Fase 5. Agenda ficticia dentro del horario configurado. No reserva nada de verdad. */
export default function Agenda({ config, facts, booking, focus, onBook, onClear }: { config: DemoConfig; facts: Facts; booking: Booking | null; focus: boolean; onBook: (b: Booking) => void; onClear: () => void }) {
  const days = useMemo(() => nextDays(config), [config]);
  const s = sectorOf(config.sector);
  const services = [...new Set([facts.service, serviceOf(config), ...extrasOf(config)])].slice(0, 4);
  const [at, setAt] = useState(1);
  const [time, setTime] = useState('');
  const [meeting, setMeeting] = useState<string>(s.meetings[0]);
  const [service, setService] = useState(services[0]);
  const day = days[at] ?? days[0];
  const booked = useReveal<HTMLDivElement>(!!booking);

  const radios = (name: string, label: string, options: readonly string[], value: string, on: (v: string) => void) => (
    <fieldset>
      <legend className="g-label">{label}</legend>
      <div className="dm-chips">{options.map((o) => <label key={o} className="dm-chip"><input type="radio" name={name} checked={value === o} onChange={() => on(o)} /><span>{o}</span></label>)}</div>
    </fieldset>
  );

  return (
    <div className="dm-split">
      <div className="dm-copy">
        <Heading title="De una conversación a una oportunidad real." text={booking ? 'La cita ya está en la agenda y la ficha se ha actualizado sola.' : `Elige un hueco para ${LEAD_NAME}. Son horas ficticias dentro del horario de ${companyOf(config)}.`} focus={focus} />
        <LeadCard facts={facts} booking={booking} compact />
      </div>

      <div className="dm-view">
        {booking ? (
          <section className="dm-panel" aria-label="Agenda de demostración">
            <div ref={booked} tabIndex={-1} className="dm-booked" role="status">
              <CalendarCheck aria-hidden="true" />
              <div>
                <p className="font-semibold">Reserva simulada confirmada</p>
                <p>{LEAD_NAME}. {booking.day} {booking.date}, {booking.time}</p>
                <p className="dm-small">{booking.service} en {companyOf(config)}. {booking.meeting}.</p>
              </div>
            </div>
            <div className="dm-week" style={{ '--cols': days.length } as React.CSSProperties} aria-hidden="true">
              <span />{days.map((d) => <span key={d.iso} data-on={d.name === booking.day}>{d.short}<small>{d.date}</small></span>)}
              {days[0].slots.map((slot, r) => [
                <span key={slot.time}>{slot.time}</span>,
                ...days.map((d) => { const mine = d.name === booking.day && slot.time === booking.time; return <i key={d.iso + slot.time} data-taken={!d.slots[r].free}>{mine && <b className="dm-drop">{LEAD_NAME}</b>}</i>; }),
              ])}
            </div>
            <button type="button" className="dm-link" onClick={onClear}>Elegir otra hora</button>
          </section>
        ) : (
          <form className="dm-panel dm-form" onSubmit={(e) => { e.preventDefault(); if (time) onBook({ day: day.name, date: day.date, time, meeting, service }); }}>
            <fieldset>
              <legend className="g-label">Día</legend>
              <div className="dm-days">{days.map((d, i) => <label key={d.iso}><input type="radio" name="dm-day" checked={i === at} onChange={() => { setAt(i); setTime(''); }} /><span><b>{d.short}</b>{d.date}</span></label>)}</div>
            </fieldset>
            <fieldset>
              <legend className="g-label">Hora{facts.preference === 'tarde' ? ' (prefiere la tarde)' : facts.preference === 'mañana' ? ' (prefiere la mañana)' : ''}</legend>
              <div className="dm-times">{day.slots.map((x) => <label key={x.time}><input type="radio" name="dm-time" disabled={!x.free} checked={time === x.time} onChange={() => setTime(x.time)} /><span>{x.time}{!x.free && <span className="sr-only"> ocupada</span>}</span></label>)}</div>
            </fieldset>
            {radios('dm-meeting', 'Tipo de cita', s.meetings, meeting, setMeeting)}
            {radios('dm-service', 'Servicio de interés', services, service, setService)}
            <button type="submit" className="btn-main w-full" disabled={!time}>{time ? `Reservar ${day.name.toLowerCase()} a las ${time}` : 'Elige una hora'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
