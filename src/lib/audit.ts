import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getClientIp } from '@/lib/security';
import type { AuditAction } from '@/lib/auditLabels';

const KEEP_DAYS = 180;

/**
 * Apunta en `audit_log` quién ha hecho qué en el panel. Nunca lanza: un fallo del registro no puede parar el trabajo.
 * No se guardan nombres ni datos de clientes en `target`, para que borrar a alguien lo borre de verdad.
 */
export async function audit(req: Request, who: { ownerId: string; userId: string }, action: AuditAction, target?: string): Promise<void> {
  try {
    const { error } = await supabaseAdmin.from('audit_log').insert({
      owner_id: who.ownerId,
      actor_id: who.userId,
      action,
      target: target?.slice(0, 200) || null,
      ip: getClientIp(req.headers),
    });
    if (error) console.error('audit_log:', error.message);
    if (Math.random() < 0.02) {
      await supabaseAdmin.from('audit_log').delete().lt('created_at', new Date(Date.now() - KEEP_DAYS * 24 * 3600_000).toISOString());
    }
  } catch {
    /* el registro no bloquea la acción */
  }
}
