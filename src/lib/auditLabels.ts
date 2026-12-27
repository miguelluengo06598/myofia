/** Acciones que quedan apuntadas en la actividad del equipo (compartido con el navegador). */
export const AUDIT_LABEL = {
  login: 'Entró en el panel',
  password_changed: 'Cambió su contraseña',
  passkey_added: 'Añadió un passkey',
  passkey_removed: 'Quitó un passkey',
  team_invited: 'Invitó a una persona',
  team_role: 'Cambió un permiso',
  team_removed: 'Quitó a una persona del equipo',
  proposal_password: 'Cambió la clave de la propuesta',
  smtp_saved: 'Cambió el correo de avisos',
  smtp_disabled: 'Desactivó el correo de avisos',
  lead_updated: 'Cambió el estado de una solicitud',
  lead_scored: 'Cambió la puntuación de una solicitud',
  scoring_changed: 'Cambió las reglas de puntuación',
  demo_on: 'Encendió el asistente IA de la landing',
  demo_off: 'Apagó el asistente IA de la landing',
  lead_deleted: 'Eliminó una solicitud',
  video_deleted: 'Eliminó un vídeo',
  avatar_deleted: 'Eliminó un avatar',
  ip_blocked: 'Bloqueó una IP',
  ip_unblocked: 'Desbloqueó una IP',
  ip_trusted: 'Añadió una IP de confianza',
  ip_untrusted: 'Quitó una IP de confianza',
} as const;

export type AuditAction = keyof typeof AUDIT_LABEL;
