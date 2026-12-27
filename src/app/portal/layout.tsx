'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthContext';
import { BrandedLoadingSpinner } from '@/components/ui/loading-logo';
import { useAgencyLogo } from '@/hooks/useAgencyLogo';
import { usePortalRole } from '@/components/portal/usePortalRole';
import PortalSidebar, { PortalBottomNav } from '@/components/portal/PortalSidebar';
import LeadsProvider from '@/components/portal/LeadsProvider';
import CommandPalette from '@/components/portal/CommandPalette';
import { useIdleSignOut } from '@/hooks/useIdleSignOut';
import { PortalRoleContext } from './context';

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading, signOut } = useAuth();
  const { logoUrl } = useAgencyLogo();
  const router = useRouter();
  const pathname = usePathname();
  const { role, loading: roleLoading, ...access } = usePortalRole();
  const { passkeyRequired } = access;
  useIdleSignOut(user, signOut);
  // La sesión puede resolverse antes de hidratar: el primer pintado debe coincidir con el del servidor.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const leave = async () => {
    await signOut();
    window.location.href = '/auth';
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/auth');
    }
    // Redirect back to a pending invite if one was saved before login
    if (!authLoading && user) {
      try {
        const raw = localStorage.getItem('pending_invite');
        if (raw) {
          localStorage.removeItem('pending_invite');
          const { url, expires } = JSON.parse(raw);
          if (url && expires && Date.now() < expires) {
            router.replace(url);
          }
        }
      } catch { /* ignore malformed entries */ }
    }
  }, [authLoading, user, router]);

  if (!mounted || authLoading || !user || roleLoading) {
    return <BrandedLoadingSpinner logoUrl={logoUrl} />;
  }

  // /portal es solo para el equipo. Si es del equipo pero la sesión se abrió sin passkey, solo se le pide volver a entrar.
  if (role !== 'agency') {
    return (
      <div className="portal-ui min-h-[100dvh] flex items-center justify-center px-4">
        <div className="card-liquid p-7 max-w-md space-y-4">
          <h1 className="text-xl font-semibold">{passkeyRequired ? 'Entra con tu passkey' : 'Esta cuenta no tiene acceso'}</h1>
          <p className="text-[15px] text-white/75">
            {passkeyRequired
              ? 'Tu cuenta se protege con huella, cara o PIN del móvil. Cierra esta sesión y entra con «Entrar con huella o passkey».'
              : 'El panel es solo para el equipo de Myofia. Si deberías tener acceso, pide una invitación al administrador.'}
          </p>
          <button onClick={leave} className="pn-btn portal-cta">Cerrar sesión</button>
        </div>
      </div>
    );
  }

  return (
    <PortalRoleContext.Provider value={{ role, ...access, loading: roleLoading }}>
      <LeadsProvider enabled>
        <div className="portal-ui h-[100dvh] flex flex-col">
          <div className="flex-1 min-h-0 flex flex-col md:flex-row">
            <PortalSidebar />
            {/* Content area (each page renders its own header) */}
            <main className="flex-1 min-w-0 min-h-0 overflow-hidden flex flex-col md:flex-row">
              {children}
            </main>
            <PortalBottomNav />
            <CommandPalette />
          </div>
        </div>
      </LeadsProvider>
    </PortalRoleContext.Provider>
  );
}
