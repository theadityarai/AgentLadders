import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { getDb, saveDb } from '@/lib/db';
import { normalizeEmail, isValidPassword } from '@/lib/sanitize';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { safeJson } from '@/lib/api-auth';

function safeTokensEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limitCheck = checkRateLimit(`reset_pw_${ip}`, { limit: 10, windowMs: 15 * 60 * 1000 });
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: `Too many password reset attempts. Please wait ${limitCheck.resetSeconds}s before trying again.` },
        { status: 429 }
      );
    }

    const { data: body, errorResponse } = await safeJson(req);
    if (errorResponse) return errorResponse;

    const { token, email, password } = body;
    if (typeof email !== 'string' || typeof token !== 'string' || typeof password !== 'string' || !email || !token || !password) {
      return NextResponse.json({ error: 'Token, email, and new password are required.' }, { status: 400 });
    }

    const cleanEmail = normalizeEmail(email);
    const passCheck = isValidPassword(password);
    if (!passCheck.valid) {
      return NextResponse.json({ error: passCheck.reason }, { status: 400 });
    }

    const db = await getDb();
    const user = db.users.find(u => (u.email || '').toLowerCase() === cleanEmail);

    const savedToken = user ? String((user as any).resetPasswordToken || '') : '';
    const expiresAt = user ? Number((user as any).resetPasswordExpires || 0) : 0;

    if (!user || !savedToken || !safeTokensEqual(savedToken, token.trim()) || !expiresAt || expiresAt < Date.now()) {
      return NextResponse.json({ error: 'Invalid or expired password reset link.' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    user.password = hashedPassword;
    user.passwordHash = hashedPassword;

    delete (user as any).resetPasswordToken;
    delete (user as any).resetPasswordExpires;

    await saveDb(db);

    return NextResponse.json({
      success: true,
      message: 'Password reset successful. You can now sign in with your new credentials.',
    });
  } catch (err) {
    console.error('Error in reset-password API:', err);
    return NextResponse.json({ error: 'Internal server error resetting password.' }, { status: 500 });
  }
}
