'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { CONSENT_EVENT, hasConsent } from '@/lib/cookieConsent';
import { GA_EXCLUDED_PREFIXES, GA_ID, gaPageView, loadGoogleAnalytics, setGaEnabled, stopGoogleAnalytics } from '@/lib/googleAnalytics';

/** Google Analytics solo con las cookies de análisis aceptadas: una visita por página, y se apaga si se retira el permiso. */
export default function GoogleAnalytics() {
  const pathname = usePathname() || '/';
  const excluded = GA_EXCLUDED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  useEffect(() => {
    if (!GA_ID) return;
    let counted = false;
    const apply = () => {
      if (!hasConsent('analytics')) { stopGoogleAnalytics(); return; }
      setGaEnabled(!excluded);
      if (excluded || counted) return;
      counted = true;
      loadGoogleAnalytics();
      gaPageView();
    };
    apply();
    window.addEventListener(CONSENT_EVENT, apply);
    return () => window.removeEventListener(CONSENT_EVENT, apply);
  }, [pathname, excluded]);

  return null;
}
