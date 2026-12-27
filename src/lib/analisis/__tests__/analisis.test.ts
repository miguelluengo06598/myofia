import { describe, expect, it } from 'vitest';
import { answerRows, asksAboutAds, EMPTY_ANSWERS, firstPendingStep, normalizeAnswers, type Answers } from '../questions';
import { recommend } from '../recommendations';
import { DEFAULT_SCORING, normalizeScoring, priorityOf, scoreAnswers } from '../scoring';
import { EMPTY_CONTACT, parseWebsite, validateContact } from '../contactFields';
import { toE164 } from '../phone';
import { normalizeAttribution, readAttribution } from '../attribution';
import { summarizeFunnel } from '../funnel';
import { bookingUrl, whatsappLink } from '../config';
import { publishableMetric, RESULT_METRIC } from '../results';
import { fanOffset } from '../portfolio';

const full: Answers = { sector: 'salud', sectorOther: '', services: ['clientes', 'whatsapp', 'crm'], management: 'excel', ads: null, budget: 'gt5000', timing: 'ya' };

describe('cuestionario', () => {
  it('pregunta por la publicidad solo si pide únicamente vídeos o campañas', () => {
    expect(asksAboutAds(['videos'])).toBe(true);
    expect(asksAboutAds(['videos', 'campanas'])).toBe(true);
    expect(asksAboutAds(['videos', 'crm'])).toBe(false);
    expect(asksAboutAds(['asesoria'])).toBe(false);
    expect(asksAboutAds([])).toBe(false);
  });
  it('descarta opciones inventadas y la variante que no toca del paso 3', () => {
    const a = normalizeAnswers({ ...full, sector: 'hackeo', services: ['videos', 'nada', 'videos'], ads: 'meta' });
    expect(a).toMatchObject({ sector: null, services: ['videos'], management: null, ads: 'meta' });
    expect(normalizeAnswers(null)).toEqual(EMPTY_ANSWERS);
  });
  it('localiza la primera pregunta pendiente', () => {
    expect(firstPendingStep(EMPTY_ANSWERS)).toBe(0);
    expect(firstPendingStep({ ...full, sector: 'otro' })).toBe(0);
    expect(firstPendingStep({ ...full, sector: 'otro', sectorOther: 'Taller' })).toBe(5);
    expect(firstPendingStep({ ...full, services: ['videos'] })).toBe(2);
    expect(firstPendingStep(full)).toBe(5);
  });
  it('resume las respuestas en texto', () => {
    expect(answerRows({ ...full, sector: 'otro', sectorOther: 'Taller' })[0]).toEqual({ label: 'Sector', value: 'Taller' });
    expect(answerRows({ ...full, management: null, ads: 'no' })[2].label).toBe('Publicidad actual');
  });
});

describe('recomendaciones', () => {
  it('son como mucho tres, siempre las mismas y sin cifras', () => {
    const all = recommend({ ...full, services: ['clientes', 'videos', 'campanas', 'whatsapp', 'telefono', 'crm', 'tareas', 'asesoria'] });
    expect(all).toHaveLength(3);
    expect(recommend(full)).toEqual(recommend(full));
    expect(JSON.stringify(recommend(full))).not.toMatch(/\d|%/);
    expect(recommend(full).map((r) => r.id)).toEqual(['captacion', 'whatsapp', 'crm']);
  });
  it('si solo pide consejo, propone algo a partir de cómo trabaja', () => {
    expect(recommend({ ...full, services: ['asesoria'], management: 'whatsapp' }).map((r) => r.id)).toEqual(['whatsapp', 'crm', 'captacion']);
    expect(recommend({ ...full, services: ['asesoria'], management: 'crm' })[0].title).toBe('Tu CRM, mejor aprovechado');
  });
});

describe('puntuación', () => {
  it('suma los pesos pedidos', () => {
    expect(scoreAnswers(full).total).toBe(100);
    expect(scoreAnswers({ ...full, budget: 'lt500', timing: 'explorando', services: ['asesoria'] }).total).toBe(20);
    expect(scoreAnswers({ ...full, budget: '1000-2000', timing: 'mes', services: ['crm', 'asesoria'] }).total).toBe(65);
    expect(scoreAnswers({ ...full, budget: 'asesoria', timing: 'trimestre', services: ['crm', 'tareas'] }).total).toBe(50);
  });
  it('separa las prioridades en 45 y 75', () => {
    expect([44, 45, 74, 75].map((n) => priorityOf(n))).toEqual(['baja', 'media', 'media', 'alta']);
  });
  it('limita una configuración rota', () => {
    expect(normalizeScoring('x')).toEqual(DEFAULT_SCORING);
    const c = normalizeScoring({ budget: { gt5000: 999, lt500: -4 }, levels: { medium: 90, high: 10 } });
    expect(c.budget.gt5000).toBe(40);
    expect(c.budget.lt500).toBe(0);
    expect(c.levels).toEqual({ medium: 90, high: 91 });
  });
});

describe('datos de contacto', () => {
  it('entiende teléfonos de varios países, con España por defecto', () => {
    expect(toE164('612 345 678', 'ES')).toBe('+34612345678');
    expect(toE164('0034 612345678', 'ES')).toBe('+34612345678');
    expect(toE164('+351 912 345 678', 'ES')).toBe('+351912345678');
    expect(toE164('55 1234 5678', 'MX')).toBe('+525512345678');
    expect(toE164('123', 'ES')).toBeNull();
    expect(toE164('hola', 'ES')).toBeNull();
  });
  it('admite web o Instagram y rechaza enlaces peligrosos', () => {
    expect(parseWebsite('miempresa.com')?.href).toBe('https://miempresa.com/');
    expect(parseWebsite('@mi.empresa')?.href).toBe('https://www.instagram.com/mi.empresa');
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'no es una web', 'localhost', 'https://a@b.com']) expect(parseWebsite(bad)).toBeNull();
  });
  it('avisa de cada campo que falta y deja opcional la web', () => {
    const ok = (p: string, c: string) => toE164(p, c) !== null;
    expect(Object.keys(validateContact(EMPTY_CONTACT, ok))).toEqual(['name', 'company', 'phone', 'email']);
    expect(validateContact({ ...EMPTY_CONTACT, name: 'Ana', company: 'Marea', phone: '612345678', email: 'ana@marea.es' }, ok)).toEqual({});
  });
});

describe('origen y embudo', () => {
  it('guarda la campaña y nunca identificadores de clic', () => {
    const a = readAttribution('https://myofia.com/analisis?utm_source=ig&utm_campaign=enero&fbclid=abc&email=a@b.es', 'https://l.instagram.com/x?u=secreto');
    expect(a).toEqual({ utm_source: 'ig', utm_campaign: 'enero', landing: '/analisis', referrer: 'l.instagram.com/x' });
    expect(normalizeAttribution({ utm_source: '<b>x</b>', otra: 1 })).toEqual({ utm_source: 'bx/b' });
  });
  it('suma recuentos y calcula el tiempo medio', () => {
    const row = (event: string, step: number, hits: number, ms_total = 0) => ({ event, step, campaign: '', hits, ms_total });
    const s = summarizeFunnel([row('landing_view', 0, 10), row('form_start', 0, 6), row('form_step_view', 1, 10), row('form_step_complete', 1, 6), row('lead_created', 0, 2, 100_000)]);
    expect(s).toMatchObject({ views: 10, starts: 6, leads: 2, avgSeconds: 50 });
    expect(s.steps[0]).toMatchObject({ views: 10, done: 6 });
    expect(s.steps[5].done).toBe(2);
  });
});

describe('botones opcionales', () => {
  it('solo aparecen si están bien configurados', () => {
    expect(bookingUrl('')).toBeNull();
    expect(bookingUrl('http://cal.com/x')).toBeNull();
    expect(bookingUrl('https://cal.com/x')).toBe('https://cal.com/x');
    expect(whatsappLink('')).toBeNull();
    expect(whatsappLink('600 000 000')).toContain('https://wa.me/34600000000?text=');
  });
});

describe('métrica y abanico', () => {
  it('la cifra no se publica sin verificar ni sin contexto', () => {
    expect(publishableMetric()).toBeNull();
    expect(publishableMetric({ ...RESULT_METRIC, verified: true })).toBeNull();
    const full = { ...RESULT_METRIC, verified: true, sector: 'a', period: 'b', leadDefinition: 'c', context: 'd' };
    expect(publishableMetric(full)).toEqual(full);
  });
  it('reparte las cartas a los lados con cualquier número', () => {
    expect([0, 1, 2, 3, 4].map((i) => fanOffset(i, 2, 5))).toEqual([-2, -1, 0, 1, 2]);
    expect([0, 1, 2, 3, 4, 5].map((i) => fanOffset(i, 5, 6))).toEqual([1, 2, 3, -2, -1, 0]);
    expect([0, 1, 2].map((i) => fanOffset(i, 1, 3))).toEqual([-1, 0, 1]);
  });
});
