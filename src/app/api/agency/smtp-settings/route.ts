/**
 * Agency SMTP Settings Management
 *
 * POST /api/agency/smtp-settings - Save SMTP settings
 * DELETE /api/agency/smtp-settings - Disable custom SMTP
 * GET /api/agency/smtp-settings - Get SMTP status
 *
 * The password is encrypted before storage.
 */
import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { encrypt, decrypt } from '@/lib/encryption';
import { checkRateLimit } from '@/lib/validation';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { requireAgencyPrincipal } from '@/lib/agencyAccess';
import { audit } from '@/lib/audit';
import { resolveEffectiveUserId } from '@/lib/teamAccess';
import { canManageBilling, getEffectiveOwnerId } from '@/lib/teamUtils';

/** Cambiar el correo de salida da acceso a la contraseña del buzón: solo dueño o administrador. */
async function soloAdmin(userId: string): Promise<NextResponse | null> {
  const { role } = await getEffectiveOwnerId(supabaseAdmin, userId);
  return canManageBilling(role) ? null : NextResponse.json({ error: 'Solo el dueño o un administrador puede cambiar el correo de salida' }, { status: 403 });
}

export const runtime = 'nodejs';


// POST: Save SMTP settings
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }
    const agencyDenied = await requireAgencyPrincipal(supabaseAdmin, user.id, req);
    if (agencyDenied) return agencyDenied;
    const notAdmin = await soloAdmin(user.id);
    if (notAdmin) return notAdmin;

    const effectiveUserId = await resolveEffectiveUserId(supabaseAdmin, user.id);

    // Rate limiting: 5 SMTP config changes per minute per user
    const rateLimitResult = checkRateLimit(`smtp-settings:${user.id}`, 5, 60 * 1000);
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a moment.' },
        { status: 429 }
      );
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('id', effectiveUserId)
      .maybeSingle();

    if (profileError || !profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    const { host, port, user: smtpUser, password, sender } = await req.json();

    // Check if user already has SMTP configured (for updates)
    const { data: existingProfile } = await supabaseAdmin
      .from('profiles')
      .select('agency_smtp_enabled, agency_smtp_pass_encrypted, agency_smtp_host, agency_smtp_user')
      .eq('id', effectiveUserId)
      .single();

    const isUpdate = existingProfile?.agency_smtp_enabled && existingProfile?.agency_smtp_pass_encrypted;

    // Validate required fields - password is optional when updating existing settings
    if (!host || !smtpUser || !sender) {
      return NextResponse.json(
        { error: 'Faltan el servidor, el usuario o el remitente' },
        { status: 400 }
      );
    }

    // Password is required for new setups, optional for updates
    if (!isUpdate && !password) {
      return NextResponse.json(
        { error: 'Escribe la contraseña del correo' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;
    if (!emailRegex.test(sender)) {
      return NextResponse.json(
        { error: 'El email del remitente no es válido' },
        { status: 400 }
      );
    }

    // Reutilizar la contraseña guardada solo contra el mismo servidor y usuario: si no, se le podría enviar a otro servidor
    if (!password && (host !== existingProfile?.agency_smtp_host || smtpUser !== existingProfile?.agency_smtp_user)) {
      return NextResponse.json({ error: 'Si cambias el servidor o el usuario, vuelve a escribir la contraseña' }, { status: 400 });
    }
    const portNum = Number(port || 587);
    if (![25, 465, 587, 2525].includes(portNum)) {
      return NextResponse.json({ error: 'Puerto SMTP no válido' }, { status: 400 });
    }

    // Determine which password to use for verification
    let passwordToUse = password;
    if (!password && isUpdate) {
      // Use existing encrypted password
      try {
        passwordToUse = decrypt(existingProfile.agency_smtp_pass_encrypted);
      } catch (decryptError) {
        console.error('Failed to decrypt existing password:', decryptError);
        return NextResponse.json(
          { error: 'Failed to retrieve existing password. Please enter your password again.' },
          { status: 400 }
        );
      }
    }

    // Test the SMTP connection
    try {
      const transporter = nodemailer.createTransport({
        host,
        port: portNum,
        secure: portNum === 465,
        requireTLS: portNum !== 465,
        connectionTimeout: 10_000,
        auth: {
          user: smtpUser,
          pass: passwordToUse,
        },
      });

      await transporter.verify();
    } catch (smtpError: any) {
      console.error('SMTP verification failed:', smtpError.message);
      return NextResponse.json(
        { error: 'No se pudo conectar con el servidor SMTP. Revisa servidor, puerto, usuario y contraseña.' },
        { status: 400 }
      );
    }

    // Prepare update data
    const updateData: Record<string, any> = {
      agency_smtp_host: host,
      agency_smtp_port: portNum,
      agency_smtp_user: smtpUser,
      agency_smtp_sender: sender,
      agency_smtp_enabled: true,
    };

    // Only update password if a new one was provided
    if (password) {
      updateData.agency_smtp_pass_encrypted = encrypt(password);
    }

    // Save settings
    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update(updateData)
      .eq('id', effectiveUserId);

    if (updateError) {
      console.error('Failed to save SMTP settings:', updateError);
      return NextResponse.json(
        { error: 'Failed to save SMTP settings' },
        { status: 500 }
      );
    }

    await audit(req, { ownerId: effectiveUserId, userId: user.id }, 'smtp_saved');
    return NextResponse.json({
      success: true,
      message: 'SMTP settings saved successfully',
    });
  } catch (error) {
    console.error('Save SMTP settings error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE: Disable custom SMTP
export async function DELETE(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }
    const agencyDenied = await requireAgencyPrincipal(supabaseAdmin, user.id, req);
    if (agencyDenied) return agencyDenied;
    const notAdmin = await soloAdmin(user.id);
    if (notAdmin) return notAdmin;

    const effectiveUserId = await resolveEffectiveUserId(supabaseAdmin, user.id);

    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({
        agency_smtp_host: null,
        agency_smtp_port: 587,
        agency_smtp_user: null,
        agency_smtp_pass_encrypted: null,
        agency_smtp_sender: null,
        agency_smtp_enabled: false,
      })
      .eq('id', effectiveUserId);

    if (updateError) {
      console.error('Failed to disable SMTP:', updateError);
      return NextResponse.json(
        { error: 'Failed to disable SMTP' },
        { status: 500 }
      );
    }

    await audit(req, { ownerId: effectiveUserId, userId: user.id }, 'smtp_disabled');
    return NextResponse.json({
      success: true,
      message: 'Custom SMTP disabled',
    });
  } catch (error) {
    console.error('Disable SMTP error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// GET: Get SMTP status
export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }
    const agencyDenied = await requireAgencyPrincipal(supabaseAdmin, user.id, req);
    if (agencyDenied) return agencyDenied;

    const effectiveUserId = await resolveEffectiveUserId(supabaseAdmin, user.id);

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('agency_smtp_host, agency_smtp_port, agency_smtp_user, agency_smtp_sender, agency_smtp_enabled')
      .eq('id', effectiveUserId)
      .maybeSingle();

    return NextResponse.json({
      enabled: profile?.agency_smtp_enabled || false,
      host: profile?.agency_smtp_host || null,
      port: profile?.agency_smtp_port || 587,
      user: profile?.agency_smtp_user || null,
      sender: profile?.agency_smtp_sender || null,
    });
  } catch (error) {
    console.error('Get SMTP status error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
