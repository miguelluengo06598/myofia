import { isValidPhoneNumber, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';

/**
 * Teléfono internacional con España por defecto. Si se escribe con «+», manda el prefijo escrito.
 * Pesa bastante: en la landing se carga aparte, cuando ya se está cerca del último paso.
 */
export function toE164(phone: string, country: string): string | null {
  const text = phone.trim().replace(/^00/, '+');
  if (!/^[+()\d\s./-]{6,25}$/.test(text) || !isValidPhoneNumber(text, country as CountryCode)) return null;
  return parsePhoneNumberFromString(text, country as CountryCode)?.number ?? null;
}
