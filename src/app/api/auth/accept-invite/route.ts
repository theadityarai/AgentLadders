import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { getDb, saveDb } from '@/lib/db';
import { isValidPassword, normalizeEmail, sanitizeString } from '@/lib/sanitize';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { safeJson } from '@/lib/api-auth';

function tokensEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function findPendingInvite(db: any, inviteToken: string, emailParam: string) {
  const cleanEmail = normalizeEmail(emailParam || '');
  const cleanToken = (inviteToken || '').trim();
  if (!cleanToken || !cleanEmail) return null;

  const agency = (db.agencies || []).find(
    (a: any) => typeof a.inviteToken === 'string' && a.inviteToken.length >= 8 && tokensEqual(a.inviteToken, cleanToken)
  );
  if (!agency) return null;

  const user = (db.users || []).find(
    (u: any) => u.agencyId === agency.id && (u.email || '').toLowerCase().trim() === cleanEmail
  );
  if (!user) return null;

  const isPending = agency.status === 'Pending Invite' || user.status === 'Pending Invite' || Boolean(agency.inviteToken);
  if (!isPending) return null;

  return { agency, user };
}

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`invite_get_${ip}`, { limit: 20, windowMs: 15 * 60 * 1000 });
  if (!rate.allowed) {
    return NextResponse.json({ valid: false, error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const invite = searchParams.get('invite') || '';
  const email = searchParams.get('email') || '';

  if (!invite || !email) {
    return NextResponse.json({ valid: false, error: 'Missing invitation token or email.' }, { status: 400 });
  }

  const db = await getDb();
  const match = findPendingInvite(db, invite, email);
  if (!match) {
    return NextResponse.json({ valid: false, error: 'This invitation link is invalid, expired, or has already been activated.' }, { status: 404 });
  }

  return NextResponse.json({
    valid: true,
    agencyName: match.agency.name,
    ownerName: match.user.name || match.agency.ownerName || 'Agency Principal',
    email: match.user.email,
    plan: match.agency.plan || 'Professional',
  });
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`invite_post_${ip}`, { limit: 10, windowMs: 15 * 60 * 1000 });
    if (!rate.allowed) {
      return NextResponse.json({ error: 'Too many activation attempts. Please try again later.' }, { status: 429 });
    }

    const { data: body, errorResponse } = await safeJson(req);
    if (errorResponse) return errorResponse;

    const { invite, email, password, name } = body;
    if (typeof invite !== 'string' || typeof email !== 'string' || typeof password !== 'string' || !invite || !email || !password) {
      return NextResponse.json({ error: 'Invitation token, email, and password are required.' }, { status: 400 });
    }

    const passCheck = isValidPassword(password);
    if (!passCheck.valid) {
      return NextResponse.json({ error: passCheck.reason }, { status: 400 });
    }

    const db = await getDb();
    const match = findPendingInvite(db, invite, email);
    if (!match) {
      return NextResponse.json({ error: 'This invitation link is invalid, expired, or already activated.' }, { status: 404 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const cleanName = typeof name === 'string' && name.trim() ? sanitizeString(name, 100) : match.user.name;

    match.user.name = cleanName;
    match.user.password = hashedPassword;
    match.user.passwordHash = hashedPassword;
    match.user.status = 'Active';
    match.user.agencyStatus = 'Active';

    match.agency.ownerName = cleanName;
    match.agency.status = 'Active';
    delete match.agency.inviteToken;
    match.agency.inviteAcceptedAt = new Date().toISOString();
    match.agency.updatedAt = new Date().toISOString();

    await saveDb(db);

    return NextResponse.json({
      success: true,
      email: match.user.email,
      agencyName: match.agency.name,
    });
  } catch (err) {
    console.error('Error activating invited account:', err);
    return NextResponse.json({ error: 'Failed to activate invited account.' }, { status: 500 });
  }
}
