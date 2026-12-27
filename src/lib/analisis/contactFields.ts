import { isValidEmail } from '@/lib/validation';

/** Datos de contacto del último paso. Se validan igual en el navegador y en el servidor. */
export interface Contact {
  name: string;
  company: string;
  phone: string;
  country: string;
  email: string;
  website: string;
  comments: string;
  commercial: boolean;
}

export const EMPTY_CONTACT: Contact = { name: '', company: '', phone: '', country: 'ES', email: '', website: '', comments: '', commercial: false };
export type ContactErrors = Partial<Record<'name' | 'company' | 'phone' | 'email' | 'website', string>>;

export const COUNTRIES: { id: string; label: string; prefix: string }[] = [
  { id: 'ES', label: 'España', prefix: '+34' },
  { id: 'AD', label: 'Andorra', prefix: '+376' },
  { id: 'DE', label: 'Alemania', prefix: '+49' },
  { id: 'AR', label: 'Argentina', prefix: '+54' },
  { id: 'BE', label: 'Bélgica', prefix: '+32' },
  { id: 'CL', label: 'Chile', prefix: '+56' },
  { id: 'CO', label: 'Colombia', prefix: '+57' },
  { id: 'EC', label: 'Ecuador', prefix: '+593' },
  { id: 'US', label: 'Estados Unidos', prefix: '+1' },
  { id: 'FR', label: 'Francia', prefix: '+33' },
  { id: 'IE', label: 'Irlanda', prefix: '+353' },
  { id: 'IT', label: 'Italia', prefix: '+39' },
  { id: 'MX', label: 'México', prefix: '+52' },
  { id: 'NL', label: 'Países Bajos', prefix: '+31' },
  { id: 'PE', label: 'Perú', prefix: '+51' },
  { id: 'PT', label: 'Portugal', prefix: '+351' },
  { id: 'GB', label: 'Reino Unido', prefix: '+44' },
  { id: 'CH', label: 'Suiza', prefix: '+41' },
];

/** «miempresa.com», «https://…» o «@miempresa» → texto limpio y enlace seguro (solo http/https). null si no se entiende. */
export function parseWebsite(raw: string): { text: string; href: string } | null {
  const text = raw.trim();
  if (!text || text.length > 300) return null;
  if (/^@[a-z0-9._]{1,30}$/i.test(text)) return { text, href: `https://www.instagram.com/${text.slice(1)}` };
  if (/\s/.test(text)) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
    if (!/^https?:$/.test(url.protocol) || !/^[^.]+(\.[^.]+)+$/.test(url.hostname) || url.username) return null;
    return { text, href: url.toString() };
  } catch {
    return null;
  }
}

export function validateContact(c: Contact, phoneOk: (phone: string, country: string) => boolean): ContactErrors {
  const e: ContactErrors = {};
  if (c.name.trim().length < 2) e.name = '¿Cómo te llamas?';
  if (c.company.trim().length < 2) e.company = 'Dinos el nombre de tu empresa';
  if (!c.phone.trim()) e.phone = 'Necesitamos un teléfono para contactarte';
  else if (!phoneOk(c.phone, c.country)) e.phone = 'Este número no parece correcto. Revisa el prefijo y las cifras';
  if (!c.email.trim()) e.email = 'Dinos a qué correo te escribimos';
  else if (!isValidEmail(c.email.trim())) e.email = 'Revisa el correo: parece que falta algo';
  if (c.website.trim() && !parseWebsite(c.website)) e.website = 'Escribe algo como tuempresa.com o @tuempresa';
  return e;
}
