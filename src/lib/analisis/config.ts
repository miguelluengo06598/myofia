import { whatsappDigits } from '@/lib/contact';

/** Botones opcionales de la confirmación. Sin configurar (o mal escritos) no aparecen. */
export function bookingUrl(raw = process.env.NEXT_PUBLIC_BOOKING_URL): string | null {
  try {
    const url = new URL((raw || '').trim());
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export function whatsappLink(raw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER): string | null {
  const digits = whatsappDigits(raw);
  return digits.length >= 10 && digits.length <= 15 ? `https://wa.me/${digits}?text=${encodeURIComponent('Hola, acabo de pedir mi análisis gratuito en vuestra web.')}` : null;
}
