import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabaseAdmin', () => ({ supabaseAdmin: {} }));

import { checkSession, hashPassword, makeSession, verifyPassword } from '@/lib/privatePages';

beforeAll(() => {
  process.env.ENCRYPTION_SECRET = 'test-secret-0123456789abcdef';
});

describe('privatePages · clave', () => {
  it('guarda un hash con sal y no la clave en claro', async () => {
    const a = await hashPassword('clave-secreta');
    const b = await hashPassword('clave-secreta');
    expect(a).toMatch(/^scrypt\$/);
    expect(a).not.toContain('clave-secreta');
    expect(a).not.toBe(b);
  });

  it('acepta la clave correcta y rechaza las demás', async () => {
    const h = await hashPassword('clave-secreta');
    expect(await verifyPassword('clave-secreta', h)).toBe(true);
    expect(await verifyPassword('Clave-secreta', h)).toBe(false);
    expect(await verifyPassword('', h)).toBe(false);
    expect(await verifyPassword('clave-secreta', 'basura')).toBe(false);
  });
});

describe('privatePages · sesión', () => {
  it('la cookie vale con el mismo hash', async () => {
    const h = await hashPassword('x123456');
    const s = makeSession('propuesta', h);
    expect(checkSession('propuesta', s.value, h)).toBe(true);
  });

  it('deja de valer al cambiar la clave, si se manipula o si falta', async () => {
    const h1 = await hashPassword('x123456');
    const h2 = await hashPassword('y123456');
    const s = makeSession('propuesta', h1);
    expect(checkSession('propuesta', s.value, h2)).toBe(false);
    expect(checkSession('propuesta', s.value.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')), h1)).toBe(false);
    const [, sig] = s.value.split('.');
    expect(checkSession('propuesta', `${Math.floor(Date.now() / 1000) + 9e6}.${sig}`, h1)).toBe(false);
    expect(checkSession('propuesta', undefined, h1)).toBe(false);
    expect(checkSession('propuesta', s.value, null)).toBe(false);
  });

  it('caduca', async () => {
    const h = await hashPassword('x123456');
    const s = makeSession('propuesta', h);
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + (s.maxAge + 60) * 1000);
    expect(checkSession('propuesta', s.value, h)).toBe(false);
    vi.useRealTimers();
  });
});
