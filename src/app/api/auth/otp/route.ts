import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getDb, saveDb } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { normalizeEmail, sanitizeString, generateSecureId } from '@/lib/sanitize';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { safeJson } from '@/lib/api-auth';

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rateLimitResult = checkRateLimit(`otp_req_${ip}`, {
    limit: 12,
    windowMs: 15 * 60 * 1000,
  });

  if (!rateLimitResult.allowed) {
    return NextResponse.json(
      { error: 'Too many OTP requests. Please wait a few minutes before trying again.' },
      {
        status: 429,
        headers: { 'Retry-After': rateLimitResult.resetSeconds.toString() },
      }
    );
  }

  try {
    const { data: body, errorResponse } = await safeJson(req);
    if (errorResponse) return errorResponse;

    const action = typeof body.action === 'string' ? body.action : 'send';
    const rawEmail = typeof body.email === 'string' ? body.email : '';
    const code = sanitizeString(body.code || '', 10);

    const session = await getServerSession(authOptions);
    const sessionEmail = session?.user?.email ? normalizeEmail(session.user.email) : '';
    const targetEmail = rawEmail ? normalizeEmail(rawEmail) : sessionEmail;

    if (!targetEmail) {
      return NextResponse.json({ error: 'Email address is required for 2FA OTP.' }, { status: 400 });
    }

    const db = await getDb();
    const user = db.users.find(u => u.email.toLowerCase() === targetEmail);

    if (action === 'send') {
      // Allow dispatching an OTP only to an active signed-in user configuring 2FA or an account with 2FA enabled
      const callerOwnsAccount = Boolean(sessionEmail && sessionEmail === targetEmail);
      if (!user || (!callerOwnsAccount && !user.twoFactorEnabled)) {
        return NextResponse.json({
          success: true,
          message: `If an account exists for ${targetEmail}, a 6-digit verification code has been dispatched.`,
        });
      }

      const generatedOtp = crypto.randomInt(100000, 1000000).toString();
      const expiresAt = Date.now() + 10 * 60 * 1000;

      (user as any).emailOtp = {
        code: generatedOtp,
        expiresAt,
      };

      await saveDb(db);

      return NextResponse.json({
        success: true,
        message: `A 6-digit verification code has been dispatched to ${targetEmail}.`,
      });
    }

    if (action === 'verify') {
      // Enabling/verifying OTP via API endpoint requires authenticated ownership of the account
      if (!sessionEmail || sessionEmail !== targetEmail || !user) {
        return NextResponse.json({ error: 'Authentication required to verify and enable 2FA.' }, { status: 401 });
      }

      if (!code || !/^\d{6}$/.test(code)) {
        return NextResponse.json({ error: 'Please enter a valid 6-digit OTP code.' }, { status: 400 });
      }

      const storedOtp = (user as any).emailOtp;
      let isValid = false;
      if (storedOtp && typeof storedOtp.code === 'string' && storedOtp.expiresAt > Date.now()) {
        const expectedBuf = Buffer.from(storedOtp.code, 'utf8');
        const submittedBuf = Buffer.from(code, 'utf8');
        isValid = expectedBuf.length === submittedBuf.length && crypto.timingSafeEqual(expectedBuf, submittedBuf);
      }

      if (!isValid) {
        return NextResponse.json({ error: 'Invalid or expired OTP verification code. Please request a new code.' }, { status: 400 });
      }

      user.twoFactorEnabled = true;
      delete (user as any).emailOtp;

      db.auditLogs = db.auditLogs || [];
      db.auditLogs.unshift({
        id: generateSecureId('aud_'),
        agencyId: user.agencyId,
        userId: user.id,
        userName: user.name || 'User',
        action: 'UPDATE',
        entity: 'UserSecurity',
        entityId: user.id,
        details: `Email One-Time Password 2FA was verified and enabled for ${targetEmail}.`,
        createdAt: new Date().toISOString(),
      });

      await saveDb(db);

      return NextResponse.json({
        success: true,
        message: 'Two-Factor Authentication has been verified and activated on your account.',
      });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (err) {
    console.error('OTP processing error:', err);
    return NextResponse.json({ error: 'Internal server error while processing OTP.' }, { status: 500 });
  }
}
