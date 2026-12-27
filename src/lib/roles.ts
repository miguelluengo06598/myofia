import type { TeamRole } from '@/lib/teamUtils';

export const ROLE_LABEL: Record<TeamRole, string> = { owner: 'Propietario', admin: 'Administrador', manager: 'Gestor', member: 'Solo lectura' };

/** Qué puede hacer cada permiso que se asigna al invitar. */
export const ROLE_HELP: Record<Exclude<TeamRole, 'owner'>, string> = {
  member: 'Ve solicitudes y vídeos, sin cambiar nada.',
  manager: 'Gestiona solicitudes, vídeos y equipo. No toca el correo ni nombra administradores.',
  admin: 'Puede hacer todo.',
};
