import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  signIn: vi.fn(),
  profile: vi.fn(),
  isAgency: vi.fn(),
  mustPasskey: vi.fn(),
  report: vi.fn(),
  countByDetail: vi.fn(),
  trust: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { signInWithPassword: m.signIn } }) }));
vi.mock('@/lib/supabaseAdmin', () => ({
  supabaseAdmin: {
    from: () => ({ select: () => ({ ilike: () => ({ maybeSingle: async () => ({ data: m.profile() }) }) }) }),
    auth: { admin: { signOut: m.signOut } },
  },
}));
vi.mock('@/lib/agencyAccess', () => ({ isAgencyPrincipal: m.isAgency }));
vi.mock('@/lib/passkeys', () => ({ mustUsePasskey: m.mustPasskey }));
vi.mock('@/lib/security', () => ({
  getClientIp: () => '203.0.113.7',
  isBlocked: vi.fn().mockResolvedValue(false),
  reportSuspicious: m.report,
  countRecentByDetail: m.countByDetail,
  trustIp: m.trust,
  alertNewAdminIp: vi.fn(),
}));

import { POST } from '../route';

const call = (body: unknown) => POST(new Request('http://localhost/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) as any);
const creds = { email: 'Staff@Myofia.com', password: 'secret-password' };

beforeEach(() => {
  vi.clearAllMocks();
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon';
  m.profile.mockReturnValue(null);
  m.isAgency.mockResolvedValue(false);
  m.mustPasskey.mockResolvedValue(false);
  m.countByDetail.mockResolvedValue(0);
  m.report.mockResolvedValue(false);
  m.trust.mockResolvedValue({ ok: true, isNew: false });
  m.signOut.mockResolvedValue({ error: null });
  m.signIn.mockResolvedValue({ data: { session: { access_token: 'at', refresh_token: 'rt' }, user: { id: 'u1' } }, error: null });
});

describe('POST /api/auth/login (password)', () => {
  it('lets a customer in with email and password', async () => {
    const res = await call(creds);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ access_token: 'at', refresh_token: 'rt' });
  });

  it('refuses the password of a staff account that must use passkeys, after checking it, and closes the new session', async () => {
    m.isAgency.mockResolvedValue(true);
    m.mustPasskey.mockResolvedValue(true);
    const res = await call(creds);
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: 'passkey_required' });
    expect(m.signIn).toHaveBeenCalledTimes(1);
    expect(m.isAgency).toHaveBeenCalledWith(expect.anything(), 'u1');
    expect(m.mustPasskey).toHaveBeenCalledWith('u1');
    expect(m.signOut).toHaveBeenCalledWith('at', 'local');
    expect(m.trust).not.toHaveBeenCalled();
  });

  it('still answers 403 passkey_required when closing the session fails', async () => {
    m.isAgency.mockResolvedValue(true);
    m.mustPasskey.mockResolvedValue(true);
    m.signOut.mockRejectedValue(new Error('network'));
    const res = await call(creds);
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: 'passkey_required' });
  });

  it('gives a wrong password for a passkey staff account the normal 401, without revealing it is staff', async () => {
    m.isAgency.mockResolvedValue(true);
    m.mustPasskey.mockResolvedValue(true);
    m.signIn.mockResolvedValue({ data: { session: null, user: null }, error: { message: 'Invalid login credentials' } });
    const res = await call(creds);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body).toEqual({ error: 'Email o contraseña incorrectos' });
    expect(m.isAgency).not.toHaveBeenCalled();
    expect(m.mustPasskey).not.toHaveBeenCalled();
    expect(m.signOut).not.toHaveBeenCalled();
    expect(m.report).toHaveBeenCalledWith(expect.objectContaining({ kind: 'login_failed' }));
  });

  it('fails closed (503) when the passkey requirement cannot be checked', async () => {
    m.isAgency.mockRejectedValue(new Error('db down'));
    const res = await call(creds);
    expect(res.status).toBe(503);
    expect(await res.json()).not.toHaveProperty('access_token');
  });

  it('still accepts the password of staff who have not registered enough passkeys yet', async () => {
    m.profile.mockReturnValue({ id: 'staff-1' });
    m.isAgency.mockResolvedValue(true);
    m.mustPasskey.mockResolvedValue(false);
    expect((await call(creds)).status).toBe(200);
  });

  it('counts a wrong password and keeps the same message whether or not the account exists', async () => {
    m.signIn.mockResolvedValue({ data: { session: null, user: null }, error: { message: 'Invalid login credentials' } });
    const res = await call(creds);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('Email o contraseña incorrectos');
    expect(m.report).toHaveBeenCalledWith(expect.objectContaining({ kind: 'login_failed', detail: 'staff@myofia.com' }));
  });

  it('pauses an account that is being attacked from many IPs', async () => {
    m.countByDetail.mockResolvedValue(10);
    expect((await call(creds)).status).toBe(429);
    expect(m.signIn).not.toHaveBeenCalled();
  });
});
