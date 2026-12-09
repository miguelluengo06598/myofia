import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

// ─── Mocks ────────────────────────────────────────────────────────────────────

const { mockSupabaseAdmin, mockGetEffectiveOwnerId } = vi.hoisted(() => {
  const mockSupabaseAdmin = { auth: { getUser: vi.fn() }, from: vi.fn() };
  return { mockSupabaseAdmin, mockGetEffectiveOwnerId: vi.fn() };
});

vi.mock('@/lib/supabaseAdmin', () => ({ supabaseAdmin: mockSupabaseAdmin }));

// Quién es «la agencia» (y la exigencia de passkey) se prueba en agencyAccess; aquí se da por buena
vi.mock('@/lib/agencyAccess', () => ({ requireAgencyPrincipal: vi.fn().mockResolvedValue(null) }));
// El rol del que llama sale de getEffectiveOwnerId; canManageTeam / canManageBilling son las reales
vi.mock('@/lib/teamUtils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/teamUtils')>()),
  getEffectiveOwnerId: mockGetEffectiveOwnerId,
}));
vi.mock('@/lib/validation', () => ({
  isValidUUID: vi.fn((id: string) => /^[0-9a-f-]{36}$/.test(id)),
}));

import { DELETE, PATCH } from '../route';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const VALID_ID = '11111111-1111-1111-1111-111111111111';

function makeDelete(id = VALID_ID, token = 'valid-token') {
  return new NextRequest(`http://localhost/api/team/members/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

function makePatch(id = VALID_ID, body: Record<string, any> = { role: 'manager' }, token = 'valid-token') {
  return new NextRequest(`http://localhost/api/team/members/${id}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function mockAuth(user: { id: string } | null) {
  mockSupabaseAdmin.auth.getUser.mockResolvedValue({
    data: { user },
    error: user ? null : { message: 'Unauthorized' },
  });
}

type Target = { member_id: string; role: string } | null;
const OTHER_MEMBER: Target = { member_id: 'member-456', role: 'member' };

function asRole(role: 'owner' | 'admin' | 'manager' | 'member') {
  mockGetEffectiveOwnerId.mockResolvedValue(
    role === 'owner'
      ? { ownerId: 'user-123', role: 'owner', isTeamMember: false }
      : { ownerId: 'owner-999', role, isTeamMember: true },
  );
}

/**
 * team_members: first the target lookup  select().eq().eq().maybeSingle(),
 * then the write                          update().eq().eq().select().
 */
function mockTeamMembers(
  target: Target = OTHER_MEMBER,
  updateResult: { data: any; error: any } = { data: [{ id: VALID_ID }], error: null },
) {
  const maybeSingle = vi.fn().mockResolvedValue({ data: target, error: null });
  const selEq2 = vi.fn().mockReturnValue({ maybeSingle });
  const selEq1 = vi.fn().mockReturnValue({ eq: selEq2 });
  const lookupSelect = vi.fn().mockReturnValue({ eq: selEq1 });

  const updSelect = vi.fn().mockResolvedValue(updateResult);
  const updEq2 = vi.fn().mockReturnValue({ select: updSelect });
  const updEq1 = vi.fn().mockReturnValue({ eq: updEq2 });
  const update = vi.fn().mockReturnValue({ eq: updEq1 });

  mockSupabaseAdmin.from.mockReturnValue({ select: lookupSelect, update });
  return { lookupSelect, selEq1, selEq2, update };
}

function mockUpdateSuccess() {
  mockTeamMembers();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth({ id: 'user-123' });
  asRole('owner');
  mockTeamMembers();
});

// ─── DELETE ───────────────────────────────────────────────────────────────────

describe('DELETE /api/team/members/[id]', () => {
  it('returns 401 without Authorization header', async () => {
    const req = new NextRequest(`http://localhost/api/team/members/${VALID_ID}`, { method: 'DELETE' });
    const res = await DELETE(req as any, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(401);
  });

  it('returns 401 for invalid token', async () => {
    mockAuth(null);
    const res = await DELETE(makeDelete() as any, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(401);
  });

  it('returns 400 for invalid UUID', async () => {
    const { isValidUUID } = await import('@/lib/validation');
    (isValidUUID as any).mockReturnValueOnce(false);
    const res = await DELETE(makeDelete('not-a-uuid') as any, { params: Promise.resolve({ id: 'not-a-uuid' }) });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('Invalid');
  });

  it('returns 403 when user cannot manage team', async () => {
    asRole('member');
    const res = await DELETE(makeDelete() as any, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(403);
  });

  it('returns 200 on successful removal', async () => {
    mockUpdateSuccess();
    const res = await DELETE(makeDelete() as any, { params: Promise.resolve({ id: VALID_ID }) });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
  });

  it('returns 500 when db update fails', async () => {
    mockTeamMembers(OTHER_MEMBER, { data: null, error: { message: 'DB error' } });

    const res = await DELETE(makeDelete() as any, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(500);
  });
});

describe('DELETE /api/team/members/[id] — who can remove whom', () => {
  const del = () => DELETE(makeDelete() as any, { params: Promise.resolve({ id: VALID_ID }) });

  it('looks the target up inside the caller\'s own team', async () => {
    const { lookupSelect, selEq1, selEq2 } = mockTeamMembers();
    asRole('manager');
    await del();
    expect(lookupSelect).toHaveBeenCalledWith('member_id, role');
    expect(selEq1).toHaveBeenCalledWith('id', VALID_ID);
    expect(selEq2).toHaveBeenCalledWith('owner_id', 'owner-999');
  });

  it('returns 404 when the member is not in the caller\'s team', async () => {
    const { update } = mockTeamMembers(null);
    const res = await del();
    expect(res.status).toBe(404);
    expect(update).not.toHaveBeenCalled();
  });

  it('returns 403 when removing yourself', async () => {
    asRole('admin');
    const { update } = mockTeamMembers({ member_id: 'user-123', role: 'admin' });
    const res = await del();
    expect(res.status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });

  it('returns 403 when a manager removes an admin', async () => {
    asRole('manager');
    const { update } = mockTeamMembers({ member_id: 'member-456', role: 'admin' });
    const res = await del();
    expect(res.status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });

  it('lets an admin remove another admin', async () => {
    asRole('admin');
    mockTeamMembers({ member_id: 'member-456', role: 'admin' });
    expect((await del()).status).toBe(200);
  });

  it('lets a manager remove a plain member', async () => {
    asRole('manager');
    mockTeamMembers({ member_id: 'member-456', role: 'member' });
    expect((await del()).status).toBe(200);
  });
});

// ─── PATCH ────────────────────────────────────────────────────────────────────

describe('PATCH /api/team/members/[id]', () => {
  it('returns 401 without Authorization header', async () => {
    const req = new NextRequest(`http://localhost/api/team/members/${VALID_ID}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'manager' }),
    });
    const res = await PATCH(req as any, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(401);
  });

  it('returns 401 for invalid token', async () => {
    mockAuth(null);
    const res = await PATCH(makePatch() as any, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(401);
  });

  it('returns 400 for invalid UUID', async () => {
    const { isValidUUID } = await import('@/lib/validation');
    (isValidUUID as any).mockReturnValueOnce(false);
    const res = await PATCH(makePatch('bad') as any, { params: Promise.resolve({ id: 'bad' }) });
    expect(res.status).toBe(400);
  });

  it('returns 403 when user cannot manage team', async () => {
    asRole('member');
    const res = await PATCH(makePatch() as any, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(403);
  });

  it('returns 400 for invalid role', async () => {
    const res = await PATCH(makePatch(VALID_ID, { role: 'superadmin' }) as any, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('role');
  });

  it('returns 200 on successful role update', async () => {
    mockUpdateSuccess();
    const res = await PATCH(makePatch() as any, { params: Promise.resolve({ id: VALID_ID }) });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
  });

  it('accepts all valid roles', async () => {
    for (const role of ['member', 'manager', 'admin']) {
      mockUpdateSuccess();
      const res = await PATCH(makePatch(VALID_ID, { role }) as any, { params: Promise.resolve({ id: VALID_ID }) });
      expect(res.status).toBe(200);
    }
  });

  it('returns 500 when db update fails', async () => {
    mockTeamMembers(OTHER_MEMBER, { data: null, error: { message: 'DB error' } });

    const res = await PATCH(makePatch() as any, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(500);
  });
});

describe('PATCH /api/team/members/[id] — who can change whom', () => {
  const patch = (role: string) => PATCH(makePatch(VALID_ID, { role }) as any, { params: Promise.resolve({ id: VALID_ID }) });

  it('returns 404 when the member is not in the caller\'s team', async () => {
    const { update } = mockTeamMembers(null);
    expect((await patch('manager')).status).toBe(404);
    expect(update).not.toHaveBeenCalled();
  });

  it('returns 403 when changing your own role', async () => {
    asRole('manager');
    const { update } = mockTeamMembers({ member_id: 'user-123', role: 'manager' });
    const res = await patch('admin');
    expect(res.status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });

  it('returns 403 when a manager grants admin', async () => {
    asRole('manager');
    const { update } = mockTeamMembers({ member_id: 'member-456', role: 'member' });
    const res = await patch('admin');
    expect(res.status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });

  it('returns 403 when a manager edits an admin (even to demote)', async () => {
    asRole('manager');
    const { update } = mockTeamMembers({ member_id: 'member-456', role: 'admin' });
    const res = await patch('member');
    expect(res.status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });

  it('lets a manager change a member to manager', async () => {
    asRole('manager');
    const { update } = mockTeamMembers({ member_id: 'member-456', role: 'member' });
    expect((await patch('manager')).status).toBe(200);
    expect(update).toHaveBeenCalledWith({ role: 'manager' });
  });

  it('lets an admin grant admin', async () => {
    asRole('admin');
    mockTeamMembers({ member_id: 'member-456', role: 'member' });
    expect((await patch('admin')).status).toBe(200);
  });
});
