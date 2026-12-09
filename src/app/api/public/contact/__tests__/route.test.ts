import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── Mocks ────────────────────────────────────────────────────────────────────

const { state, mockSupabaseAdmin, sendMail } = vi.hoisted(() => {
  const state = {
    owner: { id: 'owner-1' } as { id: string } | null,
    ownerMail: {} as Record<string, any>,
    insertError: null as null | { code?: string; message: string },
    soldOut: false,
    inserted: null as any,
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

vi.mock('@/lib/supabaseAdmin', () => ({ supabaseAdmin: mockSupabaseAdmin }));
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
  sendMail.mockClear();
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
