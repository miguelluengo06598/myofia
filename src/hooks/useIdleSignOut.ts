'use client';

import { useEffect } from 'react';
import type { User } from '@supabase/supabase-js';

export const IDLE_HOURS = 2;
const KEY = 'portal-last-activity';
const LIMIT_MS = IDLE_HOURS * 3600_000;

/** Cierra la sesión del panel tras un rato sin usarlo. La marca se comparte entre pestañas y sobrevive a cerrar el navegador. */
export function useIdleSignOut(user: User | null, signOut: () => Promise<void>) {
  const signedInAt = user?.last_sign_in_at;
  useEffect(() => {
    if (!signedInAt) return;
    const read = () => {
      try { return Number(localStorage.getItem(KEY)) || 0; } catch { return Date.now(); }
    };
    let written = 0;
    const touch = () => {
      if (Date.now() - written < 30_000) return;
      written = Date.now();
      try { localStorage.setItem(KEY, String(written)); } catch { /* sin almacenamiento no hay cierre automático */ }
    };
    let closing = false;
    // Acabar de entrar también cuenta como actividad
    const expired = () => Date.now() - Math.max(read(), new Date(signedInAt).getTime()) > LIMIT_MS;
    const check = () => {
      if (closing || !expired()) return;
      closing = true;
      signOut().finally(() => { window.location.href = '/auth'; });
    };
    const onActivity = () => { check(); if (!closing) touch(); };

    onActivity();
    const timer = window.setInterval(check, 60_000);
    const events = ['pointerdown', 'keydown', 'wheel', 'visibilitychange'] as const;
    events.forEach((e) => document.addEventListener(e, onActivity, { passive: true }));
    return () => {
      window.clearInterval(timer);
      events.forEach((e) => document.removeEventListener(e, onActivity));
    };
  }, [signedInAt]); // eslint-disable-line react-hooks/exhaustive-deps
}
