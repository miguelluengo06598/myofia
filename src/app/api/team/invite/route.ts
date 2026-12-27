import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { resolveLeadMailer, sendLeadMail } from '@/lib/leadMailer';
import { teamInviteEmail } from '@/lib/emailTemplates';
import { checkRateLimit, isValidEmail } from '@/lib/validation';
import { buildAppUrl } from '@/lib/config';
import { getEffectiveOwnerId, canManageBilling, canManageTeam } from '@/lib/teamUtils';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { audit } from '@/lib/audit';
import { requireAgencyPrincipal } from '@/lib/agencyAccess';


export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(
      authHeader.replace('Bearer ', '')
    );
    if (authError || !user) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }
    const agencyDenied = await requireAgencyPrincipal(supabaseAdmin, user.id, req);
    if (agencyDenied) return agencyDenied;

    // Rate limit: 10 invites per hour
    const rl = checkRateLimit(`team-invite:${user.id}`, 10, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Demasiadas invitaciones. Prueba más tarde.' }, { status: 429 });
    }

    // Resolve team context — admins of an existing team can also invite
    const ctx = await getEffectiveOwnerId(supabaseAdmin, user.id);
    const effectiveOwnerId = ctx.ownerId;

    // Check: only owners and admins can invite team members
    if (!canManageTeam(ctx.role)) {
      return NextResponse.json({ error: 'No tienes permiso para invitar' }, { status: 403 });
    }

    const { data: ownerProfile } = await supabaseAdmin
      .from('profiles')
      .select('full_name')
      .eq('id', effectiveOwnerId)
      .single();

    const { email, role } = await req.json();

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'El email no es válido' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Validate role
    const validRoles = ['member', 'manager', 'admin'];
    if (role && !validRoles.includes(role)) {
      return NextResponse.json({ error: 'Permiso no válido' }, { status: 400 });
    }
    // Igual que al cambiar un rol: un gestor no puede crear administradores (ni a través de otra cuenta suya)
    if (role === 'admin' && !canManageBilling(ctx.role)) {
      return NextResponse.json({ error: 'Solo el dueño o un administrador puede nombrar administradores' }, { status: 403 });
    }

    // Prevent self-invite
    if (normalizedEmail === user.email?.toLowerCase()) {
      return NextResponse.json({ error: 'No puedes invitarte a ti' }, { status: 400 });
    }

    // Prevent inviting the team owner (if an admin is inviting)
    if (ctx.isTeamMember) {
      const { data: ownerAuth } = await supabaseAdmin.auth.admin.getUserById(effectiveOwnerId);
      if (ownerAuth?.user?.email?.toLowerCase() === normalizedEmail) {
        return NextResponse.json({ error: 'Esa persona ya es la dueña del equipo' }, { status: 400 });
      }
    }

    // Check if already invited
    const { data: existing } = await supabaseAdmin
      .from('team_members')
      .select('id, status')
      .eq('owner_id', effectiveOwnerId)
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (existing && existing.status !== 'removed') {
      return NextResponse.json({ error: 'Ese email ya está invitado' }, { status: 409 });
    }

    const token = `tm_${randomBytes(24).toString('hex')}`;

    // Upsert (re-invite removed members)
    if (existing?.status === 'removed') {
      await supabaseAdmin
        .from('team_members')
        .update({
          role: role || 'member',
          status: 'pending',
          token,
          member_id: null,
          accepted_at: null,
          invited_at: new Date().toISOString(),
        })
        .eq('id', existing.id);
    } else {
      const { error: insertError } = await supabaseAdmin.from('team_members').insert({
        owner_id: effectiveOwnerId,
        email: normalizedEmail,
        role: role || 'member',
        token,
      });

      if (insertError) {
        console.error('Team invite insert error:', insertError);
        return NextResponse.json({ error: 'No se pudo crear la invitación' }, { status: 500 });
      }
    }

    await audit(req, { ownerId: effectiveOwnerId, userId: user.id }, 'team_invited', role || 'member');

    // Send invite email
    const inviteUrl = buildAppUrl(`/invite/accept-team?token=${token}`);
    const ownerName = ownerProfile?.full_name || 'Tu equipo';

    let emailSent = false;
    try {
      // Se envía con el mismo correo que los avisos (Resend o el SMTP de Ajustes), pero al invitado
      const mailer = await resolveLeadMailer(supabaseAdmin, effectiveOwnerId);
      if (!mailer) throw new Error('No hay correo configurado (Ajustes → Correo)');
      const mail = teamInviteEmail({ ownerName, role: role || 'member', inviteUrl });
      await sendLeadMail({ ...mailer, to: normalizedEmail }, { ...mail, idempotencyKey: `team-invite-${token}` });
      emailSent = true;
    } catch (emailErr) {
      console.error('Failed to send team invite email:', emailErr);
      // Don't fail the invite if email fails — the token still works
    }

    return NextResponse.json({ success: true, emailSent });
  } catch (error) {
    console.error('Team invite error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
