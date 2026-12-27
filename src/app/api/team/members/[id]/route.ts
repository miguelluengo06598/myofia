import { NextRequest, NextResponse } from 'next/server';
import { getEffectiveOwnerId, canManageTeam, canManageBilling } from '@/lib/teamUtils';
import { isValidUUID } from '@/lib/validation';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { audit } from '@/lib/audit';
import { requireAgencyPrincipal } from '@/lib/agencyAccess';


// DELETE: Remove a team member
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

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

    if (!isValidUUID(id)) {
      return NextResponse.json({ error: 'Invalid member ID' }, { status: 400 });
    }

    const ctx = await getEffectiveOwnerId(supabaseAdmin, user.id);
    if (!canManageTeam(ctx.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }
    // Nadie cambia su propio rol ni se quita a sí mismo, y solo dueño o administrador tocan a un administrador
    const { data: target } = await supabaseAdmin.from('team_members').select('member_id, role').eq('id', id).eq('owner_id', ctx.ownerId).maybeSingle();
    if (!target) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (target.member_id === user.id) return NextResponse.json({ error: 'No puedes cambiar tu propio acceso' }, { status: 403 });
    if (target.role === 'admin' && !canManageBilling(ctx.role)) return NextResponse.json({ error: 'Permission denied' }, { status: 403 });

    const { data: updated, error } = await supabaseAdmin
      .from('team_members')
      .update({ status: 'removed' })
      .eq('id', id)
      .eq('owner_id', ctx.ownerId)
      .select('id');

    if (error) {
      console.error('Remove team member error:', error);
      return NextResponse.json({ error: 'Failed to remove member' }, { status: 500 });
    }

    if (!updated || updated.length === 0) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    await audit(req, { ownerId: ctx.ownerId, userId: user.id }, 'team_removed');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Team member DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH: Update role
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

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

    if (!isValidUUID(id)) {
      return NextResponse.json({ error: 'Invalid member ID' }, { status: 400 });
    }

    const ctx = await getEffectiveOwnerId(supabaseAdmin, user.id);
    if (!canManageTeam(ctx.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }
    // Nadie cambia su propio rol ni se quita a sí mismo, y solo dueño o administrador tocan a un administrador
    const { data: target } = await supabaseAdmin.from('team_members').select('member_id, role').eq('id', id).eq('owner_id', ctx.ownerId).maybeSingle();
    if (!target) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (target.member_id === user.id) return NextResponse.json({ error: 'No puedes cambiar tu propio acceso' }, { status: 403 });
    if (target.role === 'admin' && !canManageBilling(ctx.role)) return NextResponse.json({ error: 'Permission denied' }, { status: 403 });

    const { role } = await req.json();
    const validRoles = ['member', 'manager', 'admin'];
    if (!validRoles.includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }
    if (role === 'admin' && !canManageBilling(ctx.role)) {
      return NextResponse.json({ error: 'Solo el dueño o un administrador puede nombrar administradores' }, { status: 403 });
    }

    const { data: updated, error } = await supabaseAdmin
      .from('team_members')
      .update({ role })
      .eq('id', id)
      .eq('owner_id', ctx.ownerId)
      .select('id');

    if (error) {
      console.error('Update team member role error:', error);
      return NextResponse.json({ error: 'Failed to update role' }, { status: 500 });
    }

    if (!updated || updated.length === 0) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    await audit(req, { ownerId: ctx.ownerId, userId: user.id }, 'team_role', role);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Team member PATCH error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
