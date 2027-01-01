/**
 * Llamadas que se ofrecen en /analisis. ÚNICO sitio donde se cambian los días, las horas y la duración:
 * lo usan el calendario, la API (que vuelve a comprobarlo), el panel y los avisos. Todo en hora peninsular.
 */
export const CALL = {
  /** Duración que se anuncia, en minutos */
  minutes: 30,
  /** Días de la semana: 1 lunes … 5 viernes */
  weekdays: [1, 2, 3, 4, 5],
  times: ['10:00', '11:00', '12:00', '13:00', '16:00', '17:00', '18:00'],
  /** Cuántos días se ofrecen */
  days: 10,
  /** Antelación mínima, en horas */
  notice: 3,
  /** Festivos nacionales de fecha fija (mes-día) */
  holidays: ['01-01', '01-06', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25'],
  /** Días sueltos sin llamadas: Viernes Santo, vacaciones… */
  closed: ['2027-03-26', '2028-04-14'],
};

export interface Call { date: string; time: string }
export interface CallDay { date: string; slots: { time: string; free: boolean }[] }

const ZONE = 'Europe/Madrid';
const NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const callKey = (c: Call) => `${c.date} ${c.time}`;

/** «2027-01-05 09:30» en hora peninsular, sea cual sea la zona del navegador o del servidor. */
export function madrid(at: Date): string {
  return at.toLocaleString('sv-SE', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

/** Próximos días con alguna hora libre. `taken` son horas ya pedidas («2027-01-05 10:00»). */
export function callDays(now = new Date(), taken: readonly string[] = []): CallDay[] {
  const first = madrid(new Date(now.getTime() + CALL.notice * 3600_000));
  const [y, m, d] = madrid(now).slice(0, 10).split('-').map(Number);
  const out: CallDay[] = [];
  for (let i = 0; out.length < CALL.days && i < 60; i++) {
    const day = new Date(Date.UTC(y, m - 1, d + i));
    const date = day.toISOString().slice(0, 10);
    if (!CALL.weekdays.includes(day.getUTCDay()) || CALL.holidays.includes(date.slice(5)) || CALL.closed.includes(date)) continue;
    const slots = CALL.times.map((time) => ({ time, free: `${date} ${time}` >= first && !taken.includes(`${date} ${time}`) }));
    if (slots.some((s) => s.free)) out.push({ date, slots });
  }
  return out;
}

/** Solo una fecha y una hora con forma correcta. No dice si está libre. */
export function parseCall(raw: unknown): Call | null {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && typeof r.time === 'string' && CALL.times.includes(r.time) ? { date: r.date, time: r.time } : null;
}

export const isFree = (c: Call, days: CallDay[]) => days.some((d) => d.date === c.date && d.slots.some((s) => s.time === c.time && s.free));

export function dayParts(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  const name = NAMES[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return { name, short: name.slice(0, 3), day: d, month: MONTHS[m - 1], year: y };
}

/** «martes 5 de enero, 10:00» */
export function callLabel(c: Call): string {
  const p = dayParts(c.date);
  return `${p.name} ${p.day} de ${p.month}, ${c.time}`;
}

/** Instante real de la llamada, teniendo en cuenta el cambio de hora. */
export function callStart(c: Call): Date {
  const wanted = Date.parse(`${c.date}T${c.time}:00Z`);
  const shown = Date.parse(`${madrid(new Date(wanted)).replace(' ', 'T')}:00Z`);
  return new Date(wanted - (shown - wanted));
}

/** Archivo para añadirla al calendario del móvil o del ordenador. */
export function callIcs(c: Call, id: string): string {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const start = callStart(c);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Myofia//Llamada//ES', 'BEGIN:VEVENT', `UID:${id}@myofia.com`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + CALL.minutes * 60_000))}`, 'SUMMARY:Llamada con Myofia', 'DESCRIPTION:Pendiente de que Myofia confirme la hora.', 'STATUS:TENTATIVE', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
