import { clock, daysOf, type DemoConfig } from './config';

/** Agenda ficticia, coherente con el horario configurado. Siempre sale igual para el mismo día: nada parpadea al volver. */
export interface Slot { time: string; free: boolean; late: boolean }
export interface Day { iso: string; name: string; short: string; date: string; slots: Slot[] }

const NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** Festivos nacionales de fecha fija (mes-día): no se ofrecen. */
const HOLIDAYS = ['1-1', '1-6', '5-1', '8-15', '10-12', '11-1', '12-6', '12-8', '12-25'];
const PER_DAY = 6;
/** Desde las 15:00 se considera tarde. */
const LATE = 15 * 60;

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Próximos cinco días de apertura, a partir de mañana. */
export function nextDays(c: DemoConfig, now = new Date()): Day[] {
  const open = daysOf(c).days;
  const span = (c.close - c.open) * 60 - 60;
  // Seis horas repartidas por la jornada, en punto o a y media
  const times = [...new Set(Array.from({ length: PER_DAY }, (_, i) => c.open * 60 + Math.round((span * i) / (PER_DAY - 1) / 30) * 30))];
  const out: Day[] = [];
  for (let i = 1; out.length < 5 && i < 15; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (!open.includes(d.getDay()) || HOLIDAYS.includes(`${d.getMonth() + 1}-${d.getDate()}`)) continue;
    const seed = d.getDate() + d.getMonth();
    out.push({
      iso: iso(d), name: NAMES[d.getDay()], short: NAMES[d.getDay()].slice(0, 3), date: `${d.getDate()} ${MONTHS[d.getMonth()]}`,
      slots: times.map((t, k) => ({ time: clock(t), free: (seed + k * 2) % 3 !== 0, late: t >= LATE })),
    });
  }
  return out;
}

export type Preference = 'mañana' | 'tarde';

/** Dos huecos libres para proponer, del segundo día abierto en adelante y, si se sabe, en la franja preferida. */
export function offer(c: DemoConfig, pref: Preference | null, now = new Date()): { day: Day; times: string[] } {
  const days = nextDays(c, now);
  const fits = (s: Slot) => s.free && (!pref || s.late === (pref === 'tarde'));
  const day = days.slice(1).find((d) => d.slots.filter(fits).length >= 1) ?? days[1] ?? days[0];
  const good = day.slots.filter(fits);
  const free = good.length ? good : day.slots.filter((s) => s.free);
  return { day, times: [...new Set([free[0]?.time, free[free.length - 1]?.time].filter((t): t is string => !!t))] };
}
