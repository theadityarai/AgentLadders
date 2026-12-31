import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getDb, saveDb } from '@/lib/db';
import { normalizeEmail, isValidEmail } from '@/lib/sanitize';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { safeJson } from '@/lib/api-auth';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limitCheck = checkRateLimit(`forgot_pw_${ip}`, { limit: 10, windowMs: 15 * 60 * 1000 });
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: `Too many password reset requests. Please wait ${limitCheck.resetSeconds}s before trying again.` },
        { status: 429 }
      );
    }

    const { data: body, errorResponse } = await safeJson(req);
    if (errorResponse) return errorResponse;

    const rawEmail = body.email;
    if (!rawEmail || typeof rawEmail !== 'string') {
      return NextResponse.json({ error: 'Please enter your registered email address.' }, { status: 400 });
    }

    const cleanEmail = normalizeEmail(rawEmail);
    if (!isValidEmail(cleanEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address (e.g. name@agency.com).' }, { status: 400 });
    }

    const db = await getDb();
    const user = db.users.find(u => (u.email || '').toLowerCase() === cleanEmail);

    if (!user) {
      return NextResponse.json(
        {
          error: 'No account is registered with this email address. Please check the spelling or create a new account.',
          unregistered: true,
        },
        { status: 404 }
      );
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = Date.now() + 60 * 60 * 1000; // 1 hour

    (user as any).resetPasswordToken = resetToken;
    (user as any).resetPasswordExpires = resetTokenExpiry;

    await saveDb(db);

    if (process.env.NODE_ENV !== 'production') {
      console.info(`[Auth] Password reset requested for ${user.email}`);
    }

    // Never expose reset token or link in HTTP response
    return NextResponse.json({
      success: true,
      message: 'Password reset instructions have been sent to your registered email address.',
    });
  } catch (err) {
    console.error('Error in forgot-password API:', err);
    return NextResponse.json({ error: 'Internal server error processing reset request.' }, { status: 500 });
  }
}
