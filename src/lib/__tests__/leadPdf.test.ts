import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import type { Lead } from '@/app/portal/leads/context';
import { buildLeadPdf, leadPdfName, leadSections, printable } from '../leadPdf';

const lead: Lead = { id: '1', name: 'Ștefan Muñoz 🚀', email: 'a@b.es', company: null, phone: null, message: 'Hola', status: 'new', source: 'web', notes: null, created_at: '2027-01-02T10:00:00Z' };
const latin = new Set([...Array(224).keys()].map((n) => n + 32));

describe('solicitud en PDF', () => {
  it('no se rompe con emojis ni otros alfabetos', async () => {
    expect(printable('Ștefan 🚀👍🏽 Łódź Ñ Анна', latin)).toBe('Stefan Lódz Ñ ????');
    expect((await PDFDocument.load(await buildLeadPdf({ ...lead, message: '日本 🇪🇸 \t ok\r\nfin' }))).getPageCount()).toBe(1);
  });
  it('reparte en páginas un mensaje larguísimo, también sin espacios', async () => {
    const doc = await PDFDocument.load(await buildLeadPdf({ ...lead, message: `${'x'.repeat(5000)} ${'texto largo '.repeat(600)}`, website: '100%(raro)' }));
    expect(doc.getPageCount()).toBeGreaterThan(2);
  });
  it('no inventa apartados vacíos', () => {
    expect(leadSections(lead).map((s) => s.title)).toEqual(['Contacto', 'Mensaje', 'Origen y permisos', 'Uso interno']);
  });
  it('da un nombre de archivo sencillo', () => {
    expect(leadPdfName(lead)).toBe('solicitud-stefan-munoz-2027-01-02.pdf');
    expect(leadPdfName({ ...lead, name: '日本' })).toBe('solicitud-myofia-2027-01-02.pdf');
  });
});
