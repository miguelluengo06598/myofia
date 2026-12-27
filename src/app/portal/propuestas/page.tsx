'use client';

import { Page, Panel } from '@/components/portal/ui';
import { PrivateProposal } from '@/components/settings/PrivateProposal';

export default function PropuestasPage() {
  return (
    <Page title="Propuesta" subtitle="Tu presentación comercial. Solo la abre quien tiene la clave." width="max-w-3xl">
      <Panel>
        <PrivateProposal />
      </Panel>
    </Page>
  );
}
