'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthContext';
import { Loader2 } from 'lucide-react';
import AuthShell from '@/components/studio/AuthShell';

interface InviteInfo {
  id: string;
  email: string;
  role: string;
  inviterName: string;
}

const ROLES: Record<string, string> = { admin: 'administrador', manager: 'gestor', member: 'solo lectura' };

/** La API responde en inglés: se traduce lo que puede encontrarse quien recibe la invitación. */
function inviteError(message?: string): string {
  const m = (message || '').toLowerCase();
  if (m.includes('already been used')) return 'Esta invitación ya se ha usado.';
  if (m.includes('expired')) return 'Esta invitación ha caducado. Pide que te envíen otra.';
  if (m.includes('not found') || m.includes('invalid token')) return 'No encontramos esta invitación. Revisa que el enlace esté completo.';
  if (m.includes('your own team')) return 'No puedes unirte a tu propio equipo.';
  if (m.includes('another team')) return 'Ya formas parte de otro equipo. Sal de él antes de aceptar.';
  if (m.includes('session') || m.includes('unauthorized')) return 'Tu sesión ha caducado. Vuelve a entrar.';
  return 'No hemos podido completar la invitación. Inténtalo de nuevo.';
}

function AcceptTeamInviteContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { session, loading: authLoading } = useAuth();
  const token = searchParams?.get('token') ?? '';

  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // Validate token on load
  useEffect(() => {
    if (!token) {
      setFetchError('El enlace de la invitación no es válido o está incompleto.');
      return;
    }
    fetch(`/api/team/accept?token=${encodeURIComponent(token)}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) setFetchError(inviteError(data.error));
        else setInvite(data);
      })
      .catch(() => setFetchError('No hemos podido cargar la invitación. Inténtalo de nuevo.'));
  }, [token]);

  const handleAccept = async () => {
    if (!session?.access_token) {
      // Save invite URL so the user can return after signing in
      if (typeof window !== 'undefined') {
        localStorage.setItem('pending_invite', JSON.stringify({
          url: `/invite/accept-team?token=${token}`,
          expires: Date.now() + 30 * 60 * 1000,
        }));
      }
      router.push('/auth?invite=1');
      return;
    }
    setAccepting(true);
    setAcceptError(null);
    try {
      const res = await fetch('/api/team/accept', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAcceptError(inviteError(data.error));
        return;
      }
      setDone(true);
      setTimeout(() => router.push(data.redirectTo || '/portal'), 1500);
    } catch {
      setAcceptError('Algo ha fallado. Inténtalo de nuevo.');
    } finally {
      setAccepting(false);
    }
  };

  if (authLoading || (!invite && !fetchError)) {
    return (
      <div className="home-root glass-site flex items-center justify-center min-h-screen">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--signal)]" />
      </div>
    );
  }

  if (fetchError) {
    return (
      <AuthShell>
        <h1>Esta invitación no funciona</h1>
        <p role="alert" className="mt-3 text-white/70">{fetchError}</p>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell>
        <div role="status">
          <h1>Ya eres del equipo</h1>
          <p className="mt-3 text-white/70">Te llevamos al panel…</p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div>
        <h1 className="mb-3">Te han invitado al equipo</h1>
        <p className="text-white/60 text-sm mb-6">
          <span className="text-white font-medium">{invite?.inviterName}</span> te invita a unirte a su equipo como{' '}
          <span className="text-white font-medium capitalize">{ROLES[invite?.role ?? ''] ?? invite?.role}</span>.
        </p>

        {!session && (
          <p className="text-yellow-400 text-xs mb-4">
            Antes de aceptar tendrás que entrar o crear tu cuenta.
          </p>
        )}

        {acceptError && (
          <p className="text-red-400 text-sm mb-4">{acceptError}</p>
        )}

        <button
          onClick={handleAccept}
          disabled={accepting}
          className="btn-minimal-filled w-full py-3 rounded-lg font-semibold disabled:opacity-50 transition-colors flex items-center justify-center"
        >
          {accepting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Aceptar invitación'}
        </button>
      </div>
    </AuthShell>
  );
}

export default function AcceptTeamInvitePage() {
  return (
    <Suspense fallback={
      <div className="home-root glass-site flex items-center justify-center min-h-screen">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--signal)]" />
      </div>
    }>
      <AcceptTeamInviteContent />
    </Suspense>
  );
}
