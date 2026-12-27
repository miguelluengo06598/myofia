'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/components/AuthContext';
import type { TeamRole } from '@/lib/teamUtils';

/** 'agency' = tú y tu equipo; 'free' = cualquier cliente con acceso (solo ve su propia cuenta). */
export type PortalRole = 'agency' | 'free';

export interface PortalRoleInfo {
  role: PortalRole;
  /** Es del equipo, pero esta sesión no entró con passkey: tiene que volver a entrar con él */
  passkeyRequired: boolean;
  /** Permiso dentro del equipo (solo para mostrar u ocultar botones: quien decide es el servidor) */
  teamRole: TeamRole | null;
  /** Passkeys registrados */
  passkeys: number;
  loading: boolean;
}

const CACHE_KEY = 'portal-role';
const CACHE_TTL = 2 * 60 * 1000; // 2 minutos

function getCache(): Omit<PortalRoleInfo, 'loading'> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw);
    if (Date.now() - ts > CACHE_TTL) return null;
    return (data?.role === 'agency' || data?.role === 'free') ? { role: data.role, passkeyRequired: !!data.passkeyRequired, teamRole: data.teamRole ?? null, passkeys: data.passkeys ?? 0 } : null;
  } catch { return null; }
}

function setCache(data: Omit<PortalRoleInfo, 'loading'>) {
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ data, ts: Date.now() })); } catch {}
}

export function usePortalRole(): PortalRoleInfo {
  const { user, session, loading: authLoading } = useAuth();
  const cached = getCache();
  const [info, setInfo] = useState<Omit<PortalRoleInfo, 'loading'>>(() => cached || { role: 'free', passkeyRequired: false, teamRole: null, passkeys: 0 });
  const [loading, setLoading] = useState(!cached);

  const detect = useCallback(async () => {
    if (!user || !session?.access_token) { setLoading(false); return; }
    try {
      // El servidor decide quién es la agencia (dueño o equipo): el navegador no puede inventárselo
      const res = await fetch('/api/portal/whoami', { headers: { Authorization: `Bearer ${session.access_token}` }, signal: AbortSignal.timeout(15_000) });
      const data = await res.json().catch(() => ({}));
      const result: Omit<PortalRoleInfo, 'loading'> = { role: data?.isAgency === true ? 'agency' : 'free', passkeyRequired: data?.passkeyRequired === true, teamRole: data?.teamRole ?? null, passkeys: Number(data?.passkeys) || 0 };
      setInfo(result);
      setCache(result);
    } catch (err) {
      console.error('Portal role detection failed:', err);
    } finally {
      setLoading(false);
    }
  }, [user, session?.access_token]);

  useEffect(() => {
    if (!authLoading && user) detect();
  }, [authLoading, user, detect]);

  return { ...info, loading };
}
