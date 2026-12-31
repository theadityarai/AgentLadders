import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { DEFAULT_BHK_OPTIONS, DEFAULT_PROPERTY_TYPES, DEFAULT_LEAD_SOURCES } from '@/lib/formatters';
import { isValidEmail, isValidPassword, sanitizeString, normalizeEmail, generateSecureId } from '@/lib/sanitize';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { cleanStr, safeJson } from '@/lib/api-auth';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limitCheck = checkRateLimit(`register_${ip}`, { limit: 30, windowMs: 5 * 60 * 1000 });
    if (!limitCheck.allowed) {
      const mins = Math.max(1, Math.ceil(limitCheck.resetSeconds / 60));
      return NextResponse.json(
        { error: `Too many registration attempts from this network. Please wait about ${mins} minute(s) and try again.` },
        { status: 429 }
      );
    }

    const { data: body, errorResponse } = await safeJson(req);
    if (errorResponse) return errorResponse;

    const { agency, name, email, phone, password, country, currency, plan } = body;
    const planMap: Record<string, string> = {
      starter: 'Starter',
      pro: 'Pro Agency',
      'pro agency': 'Pro Agency',
      enterprise: 'Enterprise',
      professional: 'Professional',
    };
    const normalizedPlan = planMap[cleanStr(plan, 40).toLowerCase()] || 'Pro Agency';

    if (typeof email !== 'string' || typeof password !== 'string' || typeof agency !== 'string' || !email || !password || !agency) {
      return NextResponse.json({ error: 'Agency name, email, and password are required' }, { status: 400 });
    }

    const cleanPhoneRaw = cleanStr(phone, 25);
    const digitsOnly = cleanPhoneRaw.replace(/\D/g, '');
    if (!cleanPhoneRaw || digitsOnly.length < 10) {
      return NextResponse.json({ error: 'Official Agency WhatsApp phone number is required (minimum 10 digits)' }, { status: 400 });
    }

    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail)) {
      return NextResponse.json({ error: 'Please provide a valid email address' }, { status: 400 });
    }

    const passCheck = isValidPassword(password);
    if (!passCheck.valid) {
      return NextResponse.json({ error: passCheck.reason }, { status: 400 });
    }

    const cleanAgency = sanitizeString(agency, 120);
    const cleanName = cleanStr(name, 120) || 'Agency Owner';
    const cleanCountry = cleanStr(country, 60) || 'India';
    const cleanCurrency = cleanStr(currency, 10) || 'INR';

    const db = await getDb();
    const existingUser = db.users.find(u => u.email.toLowerCase() === cleanEmail);

    if (existingUser) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const agencyId = generateSecureId('ag_');
    const userId = generateSecureId('usr_');

    db.agencies.push({
      id: agencyId,
      name: cleanAgency,
      country: cleanCountry,
      currency: cleanCurrency,
      phone: cleanPhoneRaw,
      whatsapp: cleanPhoneRaw,
      ownerName: cleanName,
      ownerEmail: cleanEmail,
      plan: normalizedPlan,
      bhkOptions: DEFAULT_BHK_OPTIONS,
      propertyTypes: DEFAULT_PROPERTY_TYPES,
      leadSources: DEFAULT_LEAD_SOURCES,
      fontFamily: 'roboto',
      colorScheme: 'emerald',
      notificationPrefs: {
        'New lead assigned': { inApp: true, email: true },
        'Task reminder': { inApp: true, email: false },
        'Site visit reminder': { inApp: true, email: true },
      },
      dummyDataSeeded: true,
      createdAt: new Date().toISOString(),
    });

    db.users.push({
      id: userId,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhoneRaw,
      password: hashedPassword,
      passwordHash: hashedPassword,
      role: 'OWNER',
      agencyId,
    });

    db.notifications.push({
      id: generateSecureId('notif_'),
      agencyId,
      title: 'Welcome to AgentLadders',
      message: 'Your agency workspace has been created successfully.',
      type: 'info',
      read: false,
      userId,
      createdAt: new Date().toISOString(),
    });

    await saveDb(db);

    return NextResponse.json({ success: true, agencyId });
  } catch (error) {
    console.error('Error in register API:', error);
    return NextResponse.json({ error: 'Internal server error during registration.' }, { status: 500 });
  }
}
