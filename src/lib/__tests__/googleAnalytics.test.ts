import { describe, expect, it } from 'vitest';
import { cleanLocation, cleanReferrer } from '../googleAnalytics';

describe('lo que se envía a Google Analytics', () => {
  it('conserva la campaña y quita todo lo demás', () => {
    expect(cleanLocation('https://x.es/analisis?utm_campaign=enero&token=abc&email=a%40b.es&fbclid=1#secreto')).toBe('https://x.es/analisis?utm_campaign=enero');
    expect(cleanLocation('https://x.es/')).toBe('https://x.es/');
  });
  it('de la web anterior solo envía el dominio', () => {
    expect(cleanReferrer('https://l.instagram.com/?u=algo&e=clave', 'https://x.es')).toBe('https://l.instagram.com/');
    expect(cleanReferrer('https://x.es/auth?token=1', 'https://x.es')).toBe('');
    expect(cleanReferrer('', 'https://x.es')).toBe('');
  });
});
