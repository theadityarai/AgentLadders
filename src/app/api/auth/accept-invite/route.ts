import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { isValidPassword, normalizeEmail, sanitizeString } from '@/lib/sanitize';

function findPendingInvite(db: any, inviteToken: string, emailParam: string) {
  const cleanEmail = normalizeEmail(emailParam || '');
  const cleanToken = (inviteToken || '').trim();
  if (!cleanToken) return null;

  const agency = (db.agencies || []).find(
    (a: any) =>
      (a.inviteToken && a.inviteToken === cleanToken) ||
      (a.status === 'Pending Invite' && a.id === cleanToken)
  );
  if (!agency) return null;

  const user = (db.users || []).find(
    (u: any) =>
      u.agencyId === agency.id &&
      (!cleanEmail || u.email?.toLowerCase().trim() === cleanEmail)
  );
  if (!user) return null;

  const isPending = agency.status === 'Pending Invite' || user.status === 'Pending Invite' || Boolean(agency.inviteToken);
  if (!isPending) return null;

  return { agency, user };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const invite = searchParams.get('invite') || '';
  const email = searchParams.get('email') || '';

  if (!invite) {
    return NextResponse.json({ valid: false, error: 'Missing invitation token.' }, { status: 400 });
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
    const body = await req.json();
    const { invite, email, password, name } = body || {};

    if (!invite || !password) {
      return NextResponse.json({ error: 'Invitation token and password are required.' }, { status: 400 });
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
    const cleanName = name ? sanitizeString(name, 100) : match.user.name;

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
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to activate invited account.' }, { status: 500 });
  }
}
