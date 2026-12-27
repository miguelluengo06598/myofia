'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/components/AuthContext';
import { supabase } from '@/lib/supabase';
import { Eye, EyeOff } from 'lucide-react';
import { Notice } from '@/components/portal/ui';

interface SmtpSettings {
  host: string;
  port: number;
  user: string;
  password: string;
  sender: string;
}

export function SmtpIntegration() {
  const { user, session } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [settings, setSettings] = useState<SmtpSettings>({
    host: '',
    port: 587,
    user: '',
    password: '',
    sender: '',
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      loadSmtpStatus();
    }
  }, [user]);

  const loadSmtpStatus = async () => {
    if (!user || !session) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('agency_smtp_host, agency_smtp_port, agency_smtp_user, agency_smtp_sender, agency_smtp_enabled')
        .eq('id', user.id)
        .single();

      if (profile?.agency_smtp_enabled) {
        setIsEnabled(true);
        setSettings({
          host: profile.agency_smtp_host || '',
          port: profile.agency_smtp_port || 587,
          user: profile.agency_smtp_user || '',
          password: '', // Password is never returned
          sender: profile.agency_smtp_sender || '',
        });
      }
    } catch (error) {
      console.error('Error loading SMTP status:', error);
    }
  };

  const handleSave = async () => {
    // Password is only required for new setups, not updates
    if (!settings.host || !settings.user || !settings.sender || !session) {
      setMessage({ type: 'error', text: 'Rellena todos los campos' });
      return;
    }

    // Password required only for initial setup
    if (!isEnabled && !settings.password) {
      setMessage({ type: 'error', text: 'Escribe la contraseña del correo' });
      return;
    }

    // Basic email validation for sender
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(settings.sender)) {
      setMessage({ type: 'error', text: 'El email del remitente no es válido' });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const response = await fetch('/api/agency/smtp-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(settings),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'No se pudo guardar');
      }

      setIsEnabled(true);
      setSettings(prev => ({ ...prev, password: '' })); // Clear password after save
      setMessage({ type: 'success', text: 'Correo guardado' });
    } catch (error: any) {
      console.error('Error saving SMTP settings:', error);
      setMessage({ type: 'error', text: error.message || 'No se pudo guardar' });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!session) return;

    setTesting(true);
    setMessage(null);

    try {
      const response = await fetch('/api/agency/smtp-settings/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'No se pudo enviar la prueba');
      }

      setMessage({ type: 'success', text: `Prueba enviada a ${user?.email}` });
    } catch (error: any) {
      console.error('Error testing SMTP:', error);
      setMessage({ type: 'error', text: error.message || 'No se pudo enviar la prueba' });
    } finally {
      setTesting(false);
    }
  };

  const handleDisable = async () => {
    if (!session) return;

    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch('/api/agency/smtp-settings', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'No se pudo desactivar');
      }

      setIsEnabled(false);
      setSettings({ host: '', port: 587, user: '', password: '', sender: '' });
      setMessage({ type: 'success', text: 'Correo desactivado' });
    } catch (error: any) {
      console.error('Error disabling SMTP:', error);
      setMessage({ type: 'error', text: error.message || 'No se pudo desactivar' });
    } finally {
      setLoading(false);
    }
  };

  const set = (k: keyof SmtpSettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setSettings((prev) => ({ ...prev, [k]: k === 'port' ? Number(e.target.value) : e.target.value }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] font-medium">{isEnabled ? `Activo: sale desde ${settings.sender}` : 'Sin configurar en el panel'}</p>
        {isEnabled && (
          <div className="flex gap-2">
            <button type="button" onClick={handleTest} disabled={testing} className="pn-btn">{testing ? 'Enviando…' : 'Enviar prueba'}</button>
            <button type="button" onClick={() => confirm('¿Desactivar este correo? Se borrará su configuración.') && handleDisable()} disabled={loading} className="pn-btn pn-btn-danger">Desactivar</button>
          </div>
        )}
      </div>
      <div className="grid sm:grid-cols-[1fr_9rem] gap-4">
        <label className="block"><span className="pn-label">Servidor SMTP</span><input required value={settings.host} onChange={set('host')} placeholder="smtp.gmail.com" className="pn-field" /></label>
        <label className="block"><span className="pn-label">Puerto</span>
          <select value={settings.port} onChange={set('port')} className="pn-field">{[587, 465, 2525, 25].map((p) => <option key={p} value={p}>{p}</option>)}</select>
        </label>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block"><span className="pn-label">Usuario</span><input required value={settings.user} onChange={set('user')} autoComplete="off" placeholder="tu@empresa.com" className="pn-field" /></label>
        <div>
          <label htmlFor="smtp-pass" className="pn-label">Contraseña de aplicación</label>
          <div className="relative">
            <input id="smtp-pass" type={showPassword ? 'text' : 'password'} required={!isEnabled} value={settings.password} onChange={set('password')} autoComplete="new-password" placeholder={isEnabled ? 'Vacía para no cambiarla' : ''} className="pn-field pr-12!" />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="pn-icon-btn absolute! right-0.5 top-0.5">{showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}</button>
          </div>
        </div>
      </div>
      <label className="block"><span className="pn-label">Remitente que verán</span><input type="email" required value={settings.sender} onChange={set('sender')} placeholder="hola@empresa.com" className="pn-field" /></label>
      <button type="submit" disabled={saving || !settings.host || !settings.user || !settings.sender || (!isEnabled && !settings.password)} className="pn-btn portal-cta">{saving ? 'Comprobando…' : isEnabled ? 'Guardar cambios' : 'Activar correo'}</button>
      <Notice msg={message && { ok: message.type === 'success', text: message.text }} />
      <p className="text-sm text-white/70">Con Gmail usa una contraseña de aplicación, no la de tu cuenta. Se guarda cifrada y no se vuelve a mostrar.</p>
    </form>
  );
}
