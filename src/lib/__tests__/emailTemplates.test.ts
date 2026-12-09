import { describe, it, expect } from 'vitest';
import { leadEmail } from '@/lib/emailTemplates';

const opts = { panelUrl: 'https://myofia.com/portal/leads?open=abc', receivedAt: new Date('2026-09-25T10:00:00Z') };

describe('leadEmail', () => {
  it('solicitud web: asunto, botones de contacto y mensaje', () => {
    const m = leadEmail({ name: 'Ana Ruiz', email: 'ana@tienda.es', phone: '692168981', company: 'Tienda Sol', message: 'Quiero vídeos' }, opts);
    expect(m.subject).toBe('Nueva solicitud desde la web — Ana Ruiz (Tienda Sol)');
    expect(m.html).toContain('https://wa.me/34692168981'); // móvil sin prefijo → con 34
    expect(m.html).toContain('mailto:ana@tienda.es');
    expect(m.html).toContain(opts.panelUrl);
    expect(m.html).toContain('Quiero vídeos');
    expect(m.text).toContain('Teléfono: 692168981');
    expect(m.text).toContain('\n');
  });

  it('escapa lo que escribe el visitante', () => {
    const m = leadEmail({ name: '<script>alert(1)</script>', message: '"><img src=x onerror=alert(1)>', phone: '600000000' }, opts);
    expect(m.html).not.toContain('<script>');
    expect(m.html).not.toContain('<img src=x');
    expect(m.html).toContain('&lt;script&gt;');
  });

  it('sin teléfono no ofrece WhatsApp', () => {
    expect(leadEmail({ name: 'A', message: 'm', email: 'a@a.es' }, opts).html).not.toContain('wa.me');
  });
});
