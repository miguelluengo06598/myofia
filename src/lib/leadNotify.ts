import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { resolveLeadMailer, sendLeadMail } from '@/lib/leadMailer';
import { leadAlertText, sendTelegram } from '@/lib/telegram';
import { leadEmail } from '@/lib/emailTemplates';

export interface NewLead {
  id?: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  message: string;
}

/** Avisa de una solicitud ya guardada por Telegram y por email. Nunca lanza: el aviso no puede perder la solicitud. */
export async function notifyNewLead(owner: { id: string; business_name?: string | null }, lead: NewLead, requestUrl: string): Promise<void> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || new URL(requestUrl).origin;
  const panelUrl = `${siteUrl}/portal/leads${lead.id ? `?open=${lead.id}` : ''}`;

  await sendTelegram(leadAlertText(lead), { label: 'Abrir en el panel', url: panelUrl });

  const mailer = await resolveLeadMailer(supabaseAdmin, owner.id).catch(() => null);
  if (!mailer) {
    console.warn('Lead guardado sin aviso por email: falta configurar RESEND_API_KEY, Ajustes → Correo o SMTP_*.');
    return;
  }
  try {
    const mail = leadEmail(lead, { brand: owner.business_name || undefined, panelUrl });
    await sendLeadMail(mailer, { ...mail, replyTo: lead.email, idempotencyKey: lead.id ? `lead-${lead.id}` : undefined });
  } catch (err) {
    console.error('Lead guardado, pero falló el aviso por email:', err);
  }
}
