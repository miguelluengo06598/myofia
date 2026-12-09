import { describe, expect, it } from 'vitest';
import { ALL_STATUSES, STATUS_LABEL, estimateSeconds, safeUrl, sanitizeAvatar, validateVideoInput } from '../videos';

const AVATAR = '3f2b8c1e-6a4d-4e0b-9a41-2c8f0b7d5e11';
const words = (n: number) => Array.from({ length: n }, () => 'hola').join(' ');

describe('estimateSeconds', () => {
  it('is 0 for empty text and grows with the words (≈ 2.5 per second)', () => {
    expect(estimateSeconds('')).toBe(0);
    expect(estimateSeconds('   ')).toBe(0);
    expect(estimateSeconds(words(5))).toBe(2);
    expect(estimateSeconds(words(100))).toBe(40);
  });
});

describe('statuses', () => {
  it('has a label for every status', () => {
    for (const s of ALL_STATUSES) expect(STATUS_LABEL[s]).toBeTruthy();
  });
});

describe('validateVideoInput', () => {
  const ok = { customerName: ' Tienda Sol ', customerEmail: 'ANA@Sol.es', avatarId: AVATAR, scriptNotes: 'Presentar la nueva colección', tone: 'Cercano', dueDate: '2026-12-20' };

  it('accepts a valid video and cleans the fields', () => {
    const r = validateVideoInput(ok);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value).toMatchObject({ customerName: 'Tienda Sol', customerEmail: 'ana@sol.es', avatarId: AVATAR, tone: 'Cercano', dueDate: '2026-12-20', driveUrl: '' });
      expect(r.seconds).toBeGreaterThan(0);
    }
  });

  it('needs a customer and some notes; email and avatar are optional', () => {
    expect(validateVideoInput({ ...ok, customerName: '' }).ok).toBe(false);
    expect(validateVideoInput({ ...ok, scriptNotes: 'ho' }).ok).toBe(false);
    expect(validateVideoInput({ ...ok, customerEmail: '', avatarId: '' }).ok).toBe(true);
    expect(validateVideoInput({ ...ok, customerEmail: 'no-email' }).ok).toBe(false);
    expect(validateVideoInput({ ...ok, avatarId: 'x' }).ok).toBe(false);
  });

  it('ignores a malformed due date', () => {
    const r = validateVideoInput({ ...ok, dueDate: 'mañana' });
    expect(r.ok && r.value.dueDate).toBeNull();
  });

  it('only accepts http(s) links for the files', () => {
    expect(validateVideoInput({ ...ok, driveUrl: 'javascript:alert(1)' }).ok).toBe(false);
    expect(validateVideoInput({ ...ok, driveUrl: 'no es un enlace' }).ok).toBe(false);
    expect(safeUrl('data:text/html,<script>')).toBe('');
    expect(safeUrl('https://x.com/a b')).toContain('https://x.com/');
    expect(validateVideoInput({ ...ok, driveUrl: 'https://drive.google.com/x' }).ok).toBe(true);
  });
});

describe('sanitizeAvatar', () => {
  it('needs a name and an http(s) image, and cleans the rest', () => {
    const a = sanitizeAvatar({ name: ' Lucía ', style: 'UGC', gender: 'Mujer', tags: ' #Belleza, belleza, moda ', image_url: 'https://cdn.example.com/lucia.jpg', preview_url: 'https://cdn.example.com/lucia.mp4' });
    expect(a).toEqual({ name: 'Lucía', style: 'UGC', gender: 'Mujer', tags: ['belleza', 'moda'], image_url: 'https://cdn.example.com/lucia.jpg', preview_url: 'https://cdn.example.com/lucia.mp4', active: true });
    expect(sanitizeAvatar({ name: '', image_url: 'https://x.com/a.jpg' })).toBeNull();
    expect(sanitizeAvatar({ name: 'X', image_url: 'javascript:alert(1)' })).toBeNull();
    expect(sanitizeAvatar({ name: 'X', image_url: 'https://x.com/a.jpg', preview_url: 'data:video/mp4;base64,AA' })?.preview_url).toBeNull();
    expect(sanitizeAvatar({ name: 'X', image_url: 'https://x.com/a.jpg', active: false })?.active).toBe(false);
  });
});
