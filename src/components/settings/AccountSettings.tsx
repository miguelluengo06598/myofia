'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { supabase } from '@/lib/supabase';
import { Notice, type Msg } from '@/components/portal/ui';

/** Tu nombre y tu email. */
export function AccountSettings() {
  const { user } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<Msg>(null);

  useEffect(() => {
    if (!user) return;
    setEmail(user.email || '');
    setFullName(String(user.user_metadata?.full_name || ''));
  }, [user]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const emailChanged = email.trim().toLowerCase() !== (user?.email || '').toLowerCase();
      const nameChanged = fullName.trim() !== String(user?.user_metadata?.full_name || '');
      if (!emailChanged && !nameChanged) {
        setProfileMsg({ ok: true, text: 'No hay cambios que guardar.' });
        return;
      }
      if (emailChanged) {
        const { error } = await supabase.auth.updateUser({ email: email.trim() });
        if (error) throw error;
      }
      if (nameChanged) {
        const { error } = await supabase.auth.updateUser({ data: { full_name: fullName.trim() } });
        if (error) throw error;
      }
      setProfileMsg({ ok: true, text: emailChanged ? 'Guardado. Te hemos enviado un enlace al nuevo email para confirmarlo.' : 'Guardado.' });
    } catch (err) {
      setProfileMsg({ ok: false, text: err instanceof Error ? err.message : 'No se pudo guardar.' });
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <form onSubmit={saveProfile} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block"><span className="pn-label">Nombre</span><input value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={120} autoComplete="name" className="pn-field" /></label>
        <label className="block"><span className="pn-label">Email</span><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="pn-field" /></label>
      </div>
      <button type="submit" disabled={savingProfile} className="pn-btn portal-cta">{savingProfile && <Loader2 className="w-4 h-4 animate-spin" />} Guardar</button>
      <Notice msg={profileMsg} />
      <p className="text-sm text-white/70">La contraseña, los passkeys y las sesiones están en <Link href="/portal/security" className="underline underline-offset-4">Seguridad</Link>.</p>
    </form>
  );
}
