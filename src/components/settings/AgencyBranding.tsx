'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/components/AuthContext';
import { supabase } from '@/lib/supabase';
import { Notice } from '@/components/portal/ui';
import { updateCachedAgencyLogo } from '@/hooks/useAgencyLogo';

export function AgencyBranding() {
  const { user, session } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [serverBusinessName, setServerBusinessName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      loadProfileData();
    }
  }, [user]);

  const loadProfileData = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('agency_logo_url, business_name')
        .eq('id', user.id)
        .single();

      if (profile?.agency_logo_url) {
        setLogoUrl(profile.agency_logo_url);
      }
      if (profile?.business_name) {
        setBusinessName(profile.business_name);
        setServerBusinessName(profile.business_name);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const handleSaveName = async () => {
    if (!user) return;
    setSavingName(true);
    setMessage(null);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ business_name: businessName.trim() || null })
        .eq('id', user.id);

      if (error) throw error;

      setServerBusinessName(businessName.trim());
      setMessage({ type: 'success', text: 'Nombre guardado' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'No se pudo guardar el nombre' });
    } finally {
      setSavingName(false);
    }
  };

  const compressImage = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (e) => {
        // SVGs don't need canvas processing — store as-is
        if (file.type === 'image/svg+xml') {
          resolve(e.target?.result as string);
          return;
        }
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const MAX = 400;
          let { width, height } = img;
          if (width > MAX || height > MAX) {
            if (width > height) { height = Math.round((height * MAX) / width); width = MAX; }
            else { width = Math.round((width * MAX) / height); height = MAX; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d')!.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !session) return;

    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Elige un archivo de imagen' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'La imagen debe pesar menos de 2 MB' });
      return;
    }

    setUploading(true);
    setMessage(null);

    try {
      const dataUrl = await compressImage(file);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ agency_logo_url: dataUrl })
        .eq('id', user?.id);

      if (updateError) throw updateError;

      setLogoUrl(dataUrl);
      if (user?.id) updateCachedAgencyLogo(dataUrl, user.id);
      setMessage({ type: 'success', text: 'Logo subido' });
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      setMessage({ type: 'error', text: error.message || 'No se pudo subir el logo' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveLogo = async () => {
    if (!user) return;

    setLoading(true);
    setMessage(null);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ agency_logo_url: null })
        .eq('id', user.id);

      if (error) throw error;

      setLogoUrl(null);
      // Update cache for loading spinners
      updateCachedAgencyLogo(null, user.id);
      setMessage({ type: 'success', text: 'Logo eliminado' });
    } catch (error: any) {
      console.error('Error removing logo:', error);
      setMessage({ type: 'error', text: error.message || 'No se pudo eliminar el logo' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={(e) => { e.preventDefault(); handleSaveName(); }}>
        <label htmlFor="business-name" className="pn-label">Nombre de la empresa</label>
        <div className="flex gap-2">
          <input id="business-name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} maxLength={80} placeholder="myofia" className="pn-field" />
          <button type="submit" disabled={savingName || businessName.trim() === serverBusinessName} className="pn-btn portal-cta">{savingName ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>

      <div>
        <span className="pn-label">Logo</span>
        <div className="flex flex-wrap items-center gap-4">
          <div className="w-24 h-24 rounded-xl border border-[var(--portal-line)] bg-[#0a0f06] flex items-center justify-center overflow-hidden shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logoUrl ? <img src={logoUrl} alt="Logo actual" className="max-w-full max-h-full object-contain" /> : <span className="text-sm text-white/70">Sin logo</span>}
          </div>
          <div className="space-y-2">
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileSelect} className="hidden" aria-label="Archivo del logo" />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="pn-btn">{uploading ? 'Subiendo…' : logoUrl ? 'Cambiar logo' : 'Subir logo'}</button>
              {logoUrl && <button type="button" onClick={handleRemoveLogo} disabled={loading} className="pn-btn pn-btn-danger">Quitar</button>}
            </div>
            <p className="text-sm text-white/70">PNG, JPG o SVG de menos de 2 MB.</p>
          </div>
        </div>
      </div>
      <Notice msg={message && { ok: message.type === 'success', text: message.text }} />
    </div>
  );
}
