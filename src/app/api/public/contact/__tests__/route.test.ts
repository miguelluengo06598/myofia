import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── Mocks ────────────────────────────────────────────────────────────────────

const { state, mockSupabaseAdmin, sendMail } = vi.hoisted(() => {
  const state = {
    owner: { id: 'owner-1' } as { id: string } | null,
    ownerMail: {} as Record<string, any>,
    insertError: null as null | { code?: string; message: string },
    soldOut: false,
    inserted: null as any,
    // Recuentos de solicitudes web en la última hora (tope global y por email)
    hourCount: 0,
    emailCount: 0,
    countQueries: [] as Array<{ ilike?: [string, string] }>,
  };

  const mockSupabaseAdmin = {
    from: vi.fn((table: string) => {
      if (table === 'profiles') {
        const chain: any = {
          select: () => chain,
          order: () => chain,
          limit: () => chain,
          eq: () => chain,
          // the owner lookup and the mailer lookup both read profiles
          maybeSingle: async () => ({ data: state.owner ? { ...state.owner, ...state.ownerMail } : null }),
        };
        return chain;
      }
      // leads
      return {
        // count queries: select('id', { count, head }).eq(...).[ilike(...)].gte(...)
        select: () => {
          const q: { ilike?: [string, string] } = {};
          state.countQueries.push(q);
          const chain: any = {
            eq: () => chain,
            gte: () => chain,
            ilike: (col: string, v: string) => { q.ilike = [col, v]; return chain; },
            then: (resolve: (v: any) => any, reject?: (e: any) => any) =>
              Promise.resolve({ count: q.ilike ? state.emailCount : state.hourCount, error: null }).then(resolve, reject),
          };
          return chain;
        },
        insert: (row: any) => {
          state.inserted = row;
          return {
            select: () => ({
              single: async () => ({
                data: state.insertError ? null : { id: 'lead-1' },
                error: state.insertError,
              }),
            }),
          };
        },
      };
    }),
  };

  return { state, mockSupabaseAdmin, sendMail: vi.fn().mockResolvedValue({}) };
});

const { mockIsBlocked, mockReportSuspicious } = vi.hoisted(() => ({
  mockIsBlocked: vi.fn(),
  mockReportSuspicious: vi.fn(),
}));

vi.mock('@/lib/supabaseAdmin', () => ({ supabaseAdmin: mockSupabaseAdmin }));
// Quién es el dueño del sitio se prueba en agencyAccess; aquí sale del estado del test
vi.mock('@/lib/agencyAccess', () => ({ getSiteOwnerId: vi.fn(async () => state.owner?.id ?? null) }));
vi.mock('@/lib/security', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/security')>()),
  isBlocked: mockIsBlocked,
  reportSuspicious: mockReportSuspicious,
}));
vi.mock('@/lib/encryption', () => ({ decrypt: (v: string) => v.replace('enc:', '') }));
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail }) } }));

import { POST } from '../route';

// ─── Helpers ──────────────────────────────────────────────────────────────────

let ipCounter = 0;

/** Every request gets its own IP so the in-memory rate limiter never interferes. */
function post(body: any): Promise<Response> {
  ipCounter += 1;
  const req = new Request('http://localhost/api/public/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.0.0.${ipCounter}` },
    body: JSON.stringify(body),
  });
  return POST(req as any) as Promise<Response>;
}

beforeEach(() => {
  state.owner = { id: 'owner-1' };
  state.ownerMail = {};
  state.soldOut = false;
  state.insertError = null;
  state.inserted = null;
  state.hourCount = 0;
  state.emailCount = 0;
  state.countQueries = [];
  sendMail.mockClear();
  mockSupabaseAdmin.from.mockClear();
  mockIsBlocked.mockReset().mockResolvedValue(false);
  mockReportSuspicious.mockReset().mockResolvedValue(false);
  delete process.env.ADMIN_EMAIL;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
});

// ─── Web form ─────────────────────────────────────────────────────────────────

describe('POST /api/public/contact — web form', () => {
  it('stores the request as a lead attached to the agency owner', async () => {
    const res = await post({ name: 'Laura Pérez', email: 'laura@empresa.com', phone: '+34 600 111 222', company: 'Marea', message: 'Queremos reels' });
    expect(res.status).toBe(200);
    expect(state.inserted).toMatchObject({ owner_id: 'owner-1', source: 'website', email: 'laura@empresa.com', phone: '+34 600 111 222', company: 'Marea', message: 'Queremos reels' });
    expect((await res.json()).id).toBe('lead-1');
  });

  it('requires name, a valid email and a message', async () => {
    expect((await post({ email: 'a@b.es', message: 'hola' })).status).toBe(400);
    expect((await post({ name: 'A', message: 'hola' })).status).toBe(400);
    expect((await post({ name: 'A', email: 'no-es-email', message: 'hola' })).status).toBe(400);
    expect((await post({ name: 'A', email: 'a@b.es' })).status).toBe(400);
    expect(state.inserted).toBeNull();
  });

  it('rejects an invalid phone but accepts none', async () => {
    expect((await post({ name: 'A', email: 'a@b.es', message: 'hola', phone: 'abc' })).status).toBe(400);
    expect((await post({ name: 'A', email: 'a@b.es', message: 'hola' })).status).toBe(200);
  });

  it('pretends success for bots that fill the honeypot and saves nothing', async () => {
    const res = await post({ name: 'Bot', email: 'b@b.es', message: 'spam', website: 'http://spam' });
    expect(res.status).toBe(200);
    expect(state.inserted).toBeNull();
  });

  it('answers 503 when there is no agency owner yet', async () => {
    state.owner = null;
    expect((await post({ name: 'A', email: 'a@b.es', message: 'hola' })).status).toBe(503);
  });

  it('answers 500 when the lead cannot be saved', async () => {
    state.insertError = { message: 'boom' };
    expect((await post({ name: 'A', email: 'a@b.es', message: 'hola' })).status).toBe(500);
  });
});

// ─── Abuse limits ─────────────────────────────────────────────────────────────

describe('POST /api/public/contact — abuse limits', () => {
  const lead = { name: 'Ana', email: 'ana@tienda.es', message: 'Quiero vídeos' };

  it('answers 403 to a blocked IP and saves nothing', async () => {
    mockIsBlocked.mockResolvedValue(true);
    const res = await post(lead);
    expect(res.status).toBe(403);
    expect(state.inserted).toBeNull();
    expect(mockSupabaseAdmin.from).not.toHaveBeenCalledWith('leads');
  });

  it('answers 429 once 60 website requests arrived in the last hour', async () => {
    state.hourCount = 60;
    const res = await post(lead);
    expect(res.status).toBe(429);
    expect(state.inserted).toBeNull();
    expect(sendMail).not.toHaveBeenCalled();
    expect(mockReportSuspicious).toHaveBeenCalledWith(expect.objectContaining({ kind: 'rate_limited' }));
  });

  it('still accepts request number 60 (59 in the last hour)', async () => {
    state.hourCount = 59;
    expect((await post(lead)).status).toBe(200);
    expect(state.inserted).not.toBeNull();
  });

  it('answers 429 once the same email sent 3 requests in the last hour', async () => {
    state.emailCount = 3;
    const res = await post(lead);
    expect(res.status).toBe(429);
    expect(state.inserted).toBeNull();
  });

  it('accepts a third request from the same email (2 in the last hour)', async () => {
    state.emailCount = 2;
    expect((await post(lead)).status).toBe(200);
  });

  it('counts by email case-insensitively and escapes LIKE wildcards', async () => {
    await post({ ...lead, email: 'a_b%c@tienda.es' });
    const emailQuery = state.countQueries.find((q) => q.ilike);
    expect(emailQuery?.ilike).toEqual(['email', String.raw`a\_b\%c@tienda.es`]);
  });
});

// ─── Notification ─────────────────────────────────────────────────────────────

describe('POST /api/public/contact — who gets the notification', () => {
  const lead = { name: 'Ana', email: 'ana@tienda.es', message: 'Quiero vídeos' };

  it('uses the SMTP saved in the panel and notifies the owner account', async () => {
    state.ownerMail = {
      email: 'duena@agencia.com',
      agency_smtp_enabled: true,
      agency_smtp_host: 'smtp.agencia.com',
      agency_smtp_port: 465,
      agency_smtp_user: 'envios@agencia.com',
      agency_smtp_sender: 'Agencia <envios@agencia.com>',
      agency_smtp_pass_encrypted: 'enc:secreto',
    };
    await post(lead);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0]).toMatchObject({ to: 'duena@agencia.com', from: 'Agencia <envios@agencia.com>' });
  });

  it('falls back to the env configuration when the panel SMTP is off', async () => {
    process.env.ADMIN_EMAIL = 'env@agencia.com';
    process.env.SMTP_USER = 'user';
    process.env.SMTP_PASS = 'pass';
    state.ownerMail = { email: 'duena@agencia.com', agency_smtp_enabled: false };
    await post(lead);
    expect(sendMail.mock.calls[0][0].to).toBe('env@agencia.com');
  });

  it('still saves the lead when no email is configured at all', async () => {
    const res = await post(lead);
    expect(res.status).toBe(200);
    expect(sendMail).not.toHaveBeenCalled();
    expect(state.inserted).not.toBeNull();
  });

  it('still saves the lead when sending the email fails', async () => {
    process.env.ADMIN_EMAIL = 'env@agencia.com';
    process.env.SMTP_USER = 'user';
    process.env.SMTP_PASS = 'pass';
    sendMail.mockRejectedValueOnce(new Error('SMTP down'));
    const res = await post(lead);
    expect(res.status).toBe(200);
    expect(state.inserted).not.toBeNull();
  });
});
