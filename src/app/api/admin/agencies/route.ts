import { NextResponse } from 'next/server';
import { saveDb, seedAgencyData } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { DEFAULT_BHK_OPTIONS, DEFAULT_PROPERTY_TYPES, DEFAULT_LEAD_SOURCES } from '@/lib/formatters';
import { isValidEmail, isValidPassword, sanitizeString, normalizeEmail, generateRandom12Digits, generateSecureId } from '@/lib/sanitize';
import { cleanStr, getTrustedOrigin, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth({ superAdmin: true });
  if (errorResponse) return errorResponse;

  const db = ctx.db;
  const agencies = db.agencies || [];
  const users = db.users || [];
  const properties = db.properties || [];
  const deals = db.deals || [];
  const leads = db.leads || [];

  const enrichedAgencies = agencies.map((ag: any) => {
    const agencyUsers = users.filter((u: any) => u.agencyId === ag.id);
    const owner = agencyUsers.find((u: any) => u.role === 'OWNER') || agencyUsers[0] || {
      name: ag.ownerName || 'Unassigned',
      email: ag.ownerEmail || 'admin@agency.com',
    };

    const agencyProperties = properties.filter((p: any) => p.agencyId === ag.id);
    const agencyDeals = deals.filter((d: any) => d.agencyId === ag.id);
    const agencyLeads = leads.filter((l: any) => l.agencyId === ag.id);
    const wonRevenue = agencyDeals
      .filter((d: any) => d.stage === 'Closed Won')
      .reduce((sum: number, d: any) => sum + (d.amount || 0), 0);

    return {
      id: ag.id,
      name: ag.name,
      subdomain: ag.subdomain || '',
      country: ag.country || 'India',
      currency: ag.currency || 'INR',
      plan: ag.plan || 'Professional',
      status: ag.status || 'Active',
      inviteToken: ag.inviteToken,
      createdAt: ag.createdAt || new Date().toISOString(),
      ownerName: owner.name,
      ownerEmail: owner.email,
      ownerPhone: owner.phone || ag.ownerPhone || ag.phone || '',
      owner: {
        name: owner.name,
        email: owner.email,
        phone: owner.phone || ag.ownerPhone || ag.phone || '',
      },
      userCount: agencyUsers.length,
      propertyCount: agencyProperties.length,
      dealCount: agencyDeals.length,
      leadCount: agencyLeads.length,
      wonRevenue,
    };
  });

  return NextResponse.json({ agencies: enrichedAgencies });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ superAdmin: true });
  if (errorResponse) return errorResponse;

  try {
    const { data, errorResponse: jsonErr } = await safeJson(req);
    if (jsonErr) return jsonErr;

    const {
      mode = 'full_setup',
      name,
      country = 'India',
      currency = 'INR',
      plan = 'Professional',
      status: inputStatus,
      ownerName,
      ownerEmail,
      ownerPassword,
      ownerPhone = '',
      subdomain = '',
      seedDemoData = false,
    } = data;

    const cleanAgencyName = cleanStr(name, 120);
    const cleanPhone = cleanStr(ownerPhone, 30);

    if (!cleanAgencyName || typeof ownerEmail !== 'string' || !ownerEmail) {
      return NextResponse.json({ error: 'Missing agency name or owner email' }, { status: 400 });
    }

    const digitsOnly = cleanPhone.replace(/\D/g, '');
    if (!cleanPhone || digitsOnly.length < 10) {
      return NextResponse.json({ error: 'Official Agency WhatsApp number is required (min 10 digits)' }, { status: 400 });
    }

    const cleanEmail = normalizeEmail(ownerEmail);
    if (!isValidEmail(cleanEmail)) {
      return NextResponse.json({ error: 'Please provide a valid owner email address' }, { status: 400 });
    }

    if (typeof ownerPassword === 'string' && ownerPassword) {
      const passCheck = isValidPassword(ownerPassword);
      if (!passCheck.valid) {
        return NextResponse.json({ error: passCheck.reason }, { status: 400 });
      }
    }

    const cleanOwnerName = cleanStr(ownerName, 100) || 'Agency Principal';
    const existing = ctx.db.users.find((u: any) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 400 });
    }

    const agencyId = generateSecureId('ag_');
    const userId = generateSecureId('usr_');
    const isInvite = mode === 'invite';
    const finalStatus = cleanStr(inputStatus, 30) || (isInvite ? 'Pending Invite' : 'Active');
    const inviteToken = generateSecureId('inv_', 16);
    const rawPassword = typeof ownerPassword === 'string' && ownerPassword ? ownerPassword : generateRandom12Digits();
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const newAgency = {
      id: agencyId,
      name: cleanAgencyName,
      subdomain: cleanStr(subdomain, 60) || cleanAgencyName.toLowerCase().replace(/[^a-z0-9]/g, ''),
      country: cleanStr(country, 60) || 'India',
      currency: cleanStr(currency, 10) || 'INR',
      plan: cleanStr(plan, 40) || 'Professional',
      status: finalStatus,
      inviteToken: isInvite ? inviteToken : undefined,
      inviteSentAt: isInvite ? new Date().toISOString() : undefined,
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
      createdAt: new Date().toISOString(),
      ownerName: cleanOwnerName,
      ownerEmail: cleanEmail,
      phone: cleanPhone,
      whatsapp: cleanPhone,
      ownerPhone: cleanPhone,
    };

    if (!ctx.db.agencies) ctx.db.agencies = [];
    ctx.db.agencies.push(newAgency);

    if (!ctx.db.users) ctx.db.users = [];
    ctx.db.users.push({
      id: userId,
      name: cleanOwnerName,
      email: cleanEmail,
      phone: cleanPhone,
      password: hashedPassword,
      passwordHash: hashedPassword,
      role: 'OWNER',
      agencyId,
      status: isInvite ? 'Pending Invite' : 'Active',
    });

    await saveDb(ctx.db);

    if (seedDemoData && !isInvite) {
      await seedAgencyData(agencyId);
    }

    const origin = getTrustedOrigin();
    const inviteLink = `${origin}/login?invite=${inviteToken}&email=${encodeURIComponent(cleanEmail)}`;

    return NextResponse.json({
      success: true,
      agency: newAgency,
      inviteToken,
      inviteLink,
    });
  } catch (err) {
    console.error('Error creating agency:', err);
    return NextResponse.json({ error: 'Failed to create agency' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ superAdmin: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Agency ID required' }, { status: 400 });
  }

  const index = (ctx.db.agencies || []).findIndex((a: any) => a.id === data.id);
  if (index === -1) {
    return NextResponse.json({ error: 'Agency not found' }, { status: 404 });
  }

  const current = ctx.db.agencies[index];
  const nextStatus = data.status !== undefined ? cleanStr(data.status, 30) : current.status;

  ctx.db.agencies[index] = {
    ...current,
    name: data.name !== undefined ? cleanStr(data.name, 120) || current.name : current.name,
    plan: data.plan !== undefined ? cleanStr(data.plan, 40) || current.plan : current.plan,
    status: nextStatus,
    country: data.country !== undefined ? cleanStr(data.country, 60) || current.country : current.country,
    currency: data.currency !== undefined ? cleanStr(data.currency, 10) || current.currency : current.currency,
    ownerName: data.ownerName !== undefined ? cleanStr(data.ownerName, 100) : current.ownerName,
    ownerEmail: data.ownerEmail !== undefined ? normalizeEmail(String(data.ownerEmail)) : current.ownerEmail,
    ownerPhone: data.ownerPhone !== undefined ? cleanStr(data.ownerPhone, 30) : current.ownerPhone,
    updatedAt: new Date().toISOString(),
  };

  if (nextStatus) {
    (ctx.db.users || []).forEach((u: any) => {
      if (u.agencyId === data.id) {
        u.agencyStatus = nextStatus;
        if (nextStatus === 'Active' && u.status === 'Pending Invite') {
          u.status = 'Active';
        }
      }
    });
  }

  await saveDb(ctx.db);
  return NextResponse.json({ success: true, agency: ctx.db.agencies[index] });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ superAdmin: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Agency ID required' }, { status: 400 });
  }

  if (id === ctx.agencyId || id === 'ag_ql21vxnd' || id === 'ag_ql21vxnd_protected') {
    return NextResponse.json({ error: 'Cannot delete active primary agency' }, { status: 400 });
  }

  const db = ctx.db as any;
  const tenantArrayKeys = [
    'agencies',
    'users',
    'properties',
    'deals',
    'leads',
    'clients',
    'tasks',
    'siteVisits',
    'supportTickets',
    'invoices',
    'payments',
    'expenses',
    'documents',
    'owners',
    'companies',
    'brokers',
    'listings',
    'calendarEvents',
    'reports',
    'notifications',
    'auditLogs',
    'historyEvents',
    'activities',
    'sharedLinks',
    'recycleBin',
    'marketingCampaigns',
  ];

  for (const key of tenantArrayKeys) {
    if (Array.isArray(db[key])) {
      db[key] = db[key].filter((item: any) => (key === 'agencies' ? item.id !== id : item.agencyId !== id));
    }
  }

  await saveDb(db);
  return NextResponse.json({ success: true, deletedId: id });
}
