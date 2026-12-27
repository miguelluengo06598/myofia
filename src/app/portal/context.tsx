'use client';

import { createContext, useContext } from 'react';
import type { PortalRoleInfo } from '@/components/portal/usePortalRole';

/** Rol y permisos de quien usa el panel, para no volver a preguntarlos en cada pantalla. */
export const PortalRoleContext = createContext<PortalRoleInfo>({ role: 'free', passkeyRequired: false, teamRole: null, passkeys: 0, loading: true });

export function usePortalRoleContext() {
  return useContext(PortalRoleContext);
}
