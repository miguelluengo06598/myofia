import { PDFDocument, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { Lead } from '@/app/portal/leads/context';
import { statusMeta } from '@/components/portal/leadMeta';
import { callLabel } from '@/lib/analisis/calls';
import { parseWebsite } from '@/lib/analisis/contactFields';
import { answerRows } from '@/lib/analisis/questions';
import { PRIORITY_LABEL, priorityOf } from '@/lib/analisis/scoring';
import { reportRows } from '@/lib/demo/report';

type Row = { label: string; value: string; href?: string };

const W = 595.28, H = 841.89, M = 48, LABEL = 150, FOOT = 64;
const INK = rgb(0.047, 0.071, 0.031), SOFT = rgb(0.33, 0.37, 0.29), LINE = rgb(0.85, 0.87, 0.81), LIME = rgb(0.827, 1, 0.235), RED = rgb(1, 0.231, 0.188);
const LOGO = 'M21 -575H275L315 -330V0H61V-369ZM504 -593Q585 -593 642 -559.5Q699 -526 729 -465.5Q759 -405 759 -324V0H505V-288Q505 -336 481.5 -362Q458 -388 414 -388Q383 -388 360.5 -374.5Q338 -361 326.5 -335.5Q315 -310 315 -274L240 -312Q254 -406 292.5 -468.5Q331 -531 386 -562Q441 -593 504 -593ZM947 -593Q1028 -593 1085.5 -559.5Q1143 -526 1173 -465.5Q1203 -405 1203 -324V0H949V-288Q949 -336 925.5 -362Q902 -388 858 -388Q827 -388 804.5 -374.5Q782 -361 770.5 -335.5Q759 -310 759 -274L684 -312Q698 -406 736 -468.5Q774 -531 829 -562Q884 -593 947 -593Z';
const ORIGIN: Record<string, string> = { utm_campaign: 'Campaña', utm_content: 'Anuncio', utm_source: 'Fuente', utm_medium: 'Medio', utm_term: 'Término', referrer: 'Llegó desde' };
const SWAP: Record<string, string> = { ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ı: 'i', '\u2011': '-', '\u2212': '-' };
const when = (d: string | Date) => new Date(d).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Madrid' });

/** La letra del PDF solo tiene caracteres occidentales: se quitan los emojis, «Ș» pasa a «S» y lo demás queda como «?». */
export function printable(text: string, known: ReadonlySet<number>): string {
  const has = (c: string) => known.has(c.codePointAt(0)!);
  let out = '';
  for (const c of text.normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\t\u00a0\u202f]/g, ' ')) {
    if (c === '\n' || has(c)) { out += c; continue; }
    if (/[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\p{Cc}\p{Cf}\p{Mn}\ufe0f\u20e3]/u.test(c)) continue;
    const plain = SWAP[c] ?? c.normalize('NFKD').replace(/\p{M}/gu, '');
    out += plain && [...plain].every(has) ? plain : '?';
  }
  return out.replace(/ {2,}/g, ' ');
}

/** Parte el texto en líneas que caben en `width`; una palabra más larga que la línea se corta. */
function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const fits = (s: string) => s.length <= width && font.widthOfTextAtSize(s, size) <= width; // ninguna línea tiene más letras que puntos
  return text.split('\n').flatMap((paragraph) => {
    const lines: string[] = [];
    let line = '';
    for (let word of paragraph.split(' ')) {
      if (fits(line ? `${line} ${word}` : word)) { line = line ? `${line} ${word}` : word; continue; }
      if (line) lines.push(line);
      while (!fits(word)) {
        let n = 1;
        while (n < word.length && fits(word.slice(0, n + 1))) n++;
        lines.push(word.slice(0, n));
        word = word.slice(n);
      }
      line = word;
    }
    return [...lines, line];
  });
}

/** Apartados de la ficha, en el mismo orden que en el panel. */
export function leadSections(lead: Lead): { title: string; rows: Row[] }[] {
  const q = lead.questionnaire;
  const site = lead.website ? parseWebsite(lead.website) : null;
  const score = lead.score_manual ?? lead.score ?? null;
  const rows = (r: (Row | false | null | undefined | '')[]) => r.filter((x): x is Row => !!x && !!x.value);
  return [
    { title: 'Contacto', rows: rows([
      lead.phone && { label: 'Teléfono', value: lead.phone, href: `tel:${lead.phone.replace(/[^\d+]/g, '')}` },
      lead.email && { label: 'Email', value: lead.email, href: `mailto:${lead.email}` },
      lead.website && { label: 'Web o Instagram', value: site?.text ?? lead.website, href: site?.href },
    ]) },
    q
      ? { title: 'Respuestas', rows: rows([...answerRows(q.answers), q.comments && { label: 'Comentarios', value: q.comments }]) }
      : { title: 'Mensaje', rows: rows([{ label: 'Lo que escribió', value: lead.message }]) },
    { title: 'Lo que le recomendamos', rows: (q?.recommendations ?? []).map((r, i) => ({ label: `Opción ${i + 1}`, value: r.title })) },
    { title: 'Lo que ha probado en la demo', rows: q?.demo ? reportRows(q.demo) : [] },
    { title: 'Origen y permisos', rows: rows([
      { label: 'Recibida', value: when(lead.created_at) },
      q && { label: 'Formulario', value: q.demo ? 'Demo interactiva' : 'Página de análisis' },
      ...Object.entries(ORIGIN).map(([k, label]) => ({ label, value: lead.attribution?.[k] ?? '' })),
      q && { label: 'Comunicaciones', value: lead.consents?.commercial?.granted ? 'Acepta recibir novedades y ofertas' : 'No acepta recibir novedades ni ofertas' },
    ]) },
    { title: 'Uso interno', rows: rows([
      { label: 'Estado', value: statusMeta(lead.status).label },
      score !== null && { label: 'Puntuación', value: `${score} de 100 (${PRIORITY_LABEL[priorityOf(score, lead.score_detail?.levels)].toLowerCase()})` },
      ...(lead.score_manual == null ? lead.score_detail?.parts ?? [] : []).map((p) => ({ label: p.label, value: `${p.points} de ${p.max}. ${p.reason}` })),
      lead.notes?.trim() && { label: 'Notas', value: lead.notes.trim() },
    ]) },
  ].filter((s) => s.rows.length);
}

export async function buildLeadPdf(lead: Lead): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const known = new Set(regular.getCharacterSet());
  const clean = (s: string) => printable(s, known);
  doc.setTitle(`Solicitud de ${lead.name}`); doc.setAuthor('Myofia'); doc.setLanguage('es-ES');

  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  const room = (h: number) => { if (y - h < FOOT) { page = doc.addPage([W, H]); y = H - M; } };
  const text = (s: string, x: number, size: number, font = regular, color = INK) => page.drawText(s, { x, y: y - size, size, font, color });
  const link = (href: string, x: number, width: number, h: number) => page.node.addAnnot(doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [x, y - h, x + width, y], Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: PDFString.of(encodeURI(decodeURI(href)).replace(/[()\\]/g, encodeURIComponent)) } })));

  // Cabecera: logo, nombre y empresa
  const k = 40 / 512, top = H - M;
  page.drawSvgPath('M112 0H400Q512 0 512 112V400Q512 512 400 512H112Q0 512 0 400V112Q0 0 112 0Z', { x: M, y: top, scale: k, color: INK });
  page.drawSvgPath(LOGO, { x: M + 19.6 * k, y: top - 340.65 * k, scale: 0.2855 * k, color: LIME });
  page.drawCircle({ x: M + 446.4 * k, y: top - 233.6 * k, size: 40 * k, color: RED });
  const date = `Recibida el ${new Date(lead.created_at).toLocaleDateString('es-ES', { dateStyle: 'long', timeZone: 'Europe/Madrid' })}`;
  y = top - 14;
  text(date, W - M - regular.widthOfTextAtSize(date, 10), 10, regular, SOFT);
  y = top - 66;
  for (const l of wrap(clean(lead.name), bold, 24, W - 2 * M)) { room(30); text(l, M, 24, bold); y -= 30; }
  if (lead.company) for (const l of wrap(clean(lead.company), regular, 13, W - 2 * M)) { room(19); text(l, M, 13, regular, SOFT); y -= 19; }

  // Lo primero que hace falta saber: cuándo llamar
  const call = lead.questionnaire?.call;
  if (call !== undefined) {
    y -= 12;
    const label = call ? callLabel(call) : '';
    page.drawRectangle({ x: M, y: y - 52, width: W - 2 * M, height: 52, color: LIME });
    y -= 10; text(call ? 'Llamada (hora peninsular)' : 'Llamada', M + 14, 10);
    y -= 15; text(call ? label[0].toUpperCase() + label.slice(1) : 'Sin hora: prefiere que le llaméis vosotros', M + 14, 14, bold);
    y -= 27;
  }

  for (const { title, rows } of leadSections(lead)) {
    // Un apartado corto no se parte entre dos páginas
    const height = rows.reduce((h, r) => h + 11 + 15 * wrap(clean(r.value), regular, 10.5, W - 2 * M - LABEL).length, 45);
    room(height < 340 ? height : 70);
    y -= 24; text(title, M, 13, bold); y -= 21;
    for (const r of rows) {
      const names = wrap(clean(r.label), regular, 10.5, LABEL - 14);
      const values = wrap(clean(r.value), regular, 10.5, W - 2 * M - LABEL);
      room(15 * Math.min(names.length, 3) + 12);
      page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: LINE });
      y -= 6;
      for (let i = 0; i < Math.max(names.length, values.length); i++) {
        room(15);
        if (names[i]) text(names[i], M, 10.5, regular, SOFT);
        if (values[i]) {
          text(values[i], M + LABEL, 10.5);
          if (r.href) try { link(r.href, M + LABEL, regular.widthOfTextAtSize(values[i], 10.5), 15); } catch { /* dirección mal escrita: queda como texto */ }
        }
        y -= 15;
      }
      y -= 5;
    }
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const n = `Página ${i + 1} de ${pages.length}`;
    p.drawText('Documento interno de Myofia. Contiene datos personales.', { x: M, y: 32, size: 8.5, font: regular, color: SOFT });
    p.drawText(n, { x: W - M - regular.widthOfTextAtSize(n, 8.5), y: 32, size: 8.5, font: regular, color: SOFT });
  });
  return doc.save();
}

export function leadPdfName(lead: Pick<Lead, 'name' | 'created_at'>): string {
  const slug = lead.name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50).replace(/-$/, '');
  return `solicitud-${slug || 'myofia'}-${lead.created_at.slice(0, 10)}.pdf`;
}

/** Se crea en el propio navegador: los datos del contacto no salen de él. */
export async function downloadLeadPdf(lead: Lead) {
  const bytes = await buildLeadPdf(lead);
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = leadPdfName(lead);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000); // algún móvil tarda en empezar la descarga
}
