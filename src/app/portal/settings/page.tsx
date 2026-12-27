'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AccountSettings } from '@/components/settings/AccountSettings';
import { AgencyBranding } from '@/components/settings/AgencyBranding';
import { TeamMembers } from '@/components/settings/TeamMembers';
import { SmtpIntegration } from '@/components/settings/SmtpIntegration';
import { LeadScoring } from '@/components/settings/LeadScoring';
import { usePortalRoleContext } from '@/app/portal/context';
import { Page, Panel, Tabs } from '@/components/portal/ui';

type Tab = 'cuenta' | 'equipo' | 'empresa' | 'correo' | 'puntuacion';

function Settings() {
  const { teamRole } = usePortalRoleContext();
  const router = useRouter();
  const wanted = useSearchParams()?.get('tab');

  // Cada persona ve solo lo que el servidor le deja cambiar. La marca se guarda en el perfil del propietario.
  const tabs: { id: Tab; label: string }[] = [{ id: 'cuenta', label: 'Cuenta' }];
  if (teamRole && teamRole !== 'member') tabs.push({ id: 'equipo', label: 'Equipo' });
  if (teamRole === 'owner') tabs.push({ id: 'empresa', label: 'Empresa' });
  if (teamRole === 'owner' || teamRole === 'admin') tabs.push({ id: 'correo', label: 'Correo' });
  if (teamRole && teamRole !== 'member') tabs.push({ id: 'puntuacion', label: 'Puntuación' });
  const tab = tabs.find((t) => t.id === wanted)?.id ?? 'cuenta';

  return (
    <Page
      title="Ajustes"
      width="max-w-3xl"
      tabs={tabs.length > 1 && <Tabs label="Ajustes" value={tab} onChange={(t) => router.replace(`/portal/settings?tab=${t}`)} items={tabs} />}
    >
      {tab === 'cuenta' && <Panel title="Tus datos"><AccountSettings /></Panel>}
      {tab === 'equipo' && <Panel title="Equipo" text="Quién puede entrar en el panel y qué puede hacer."><TeamMembers /></Panel>}
      {tab === 'empresa' && <Panel title="Nombre y logo" text="Se ven en la web, en la pantalla de acceso y en el panel."><AgencyBranding /></Panel>}
      {tab === 'correo' && <Panel title="Correo de salida" text="Desde aquí salen los avisos de solicitudes nuevas y las invitaciones al equipo."><SmtpIntegration /></Panel>}
      {tab === 'puntuacion' && <Panel title="Puntuación de solicitudes" text="Ordena por prioridad lo que llega desde /analisis. Es orientativa: no descarta a nadie y puedes corregirla en cada ficha."><LeadScoring /></Panel>}
    </Page>
  );
}

export default function PortalSettingsPage() {
  return <Suspense fallback={null}><Settings /></Suspense>;
}
