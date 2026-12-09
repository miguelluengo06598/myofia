'use client';

import { Page, Panel } from '@/components/portal/ui';
import { PrivateProposal } from '@/components/settings/PrivateProposal';

export default function PropuestasPage() {
  return (
    <Page title="Propuestas" subtitle="Páginas privadas que solo abre quien tiene la clave" width="max-w-3xl">
      <Panel title="Propuesta de Myofia · /propuesta">
        <PrivateProposal />
      </Panel>
    </Page>
  );
}
