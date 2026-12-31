import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency, archiveDeletedRecord } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { trackEntityCreate, trackEntityUpdate } from '@/lib/history';
import { cleanStr, requireAuth, safeJson, sanitizeStringArray } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.leads || []).filter(l => l.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyLeads = (ctx.db.leads || []).filter(l => l.agencyId === ctx.agencyId);
  return NextResponse.json({ leads: agencyLeads });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const cleanName = cleanStr(data.name, 100);
  if (!cleanName || cleanName.length < 2) {
    return NextResponse.json({ error: 'Client / lead name is required (minimum 2 characters).' }, { status: 400 });
  }
  const phoneRaw = cleanStr(data.phone, 30);
  const cleanPhoneDigits = phoneRaw.replace(/\D/g, '').slice(-10);
  if (!phoneRaw || cleanPhoneDigits.length !== 10) {
    return NextResponse.json({ error: 'A valid 10-digit mobile number is required.' }, { status: 400 });
  }
  const cleanStatus = cleanStr(data.status, 50);
  if (!cleanStatus) {
    return NextResponse.json({ error: 'Inquiry pipeline status is required.' }, { status: 400 });
  }

  if (data.forceDuplicate !== true) {
    const existingLead = (ctx.db.leads || []).find(
      l =>
        l.agencyId === ctx.agencyId &&
        l.phone &&
        l.phone.replace(/\D/g, '').slice(-10) === cleanPhoneDigits
    );
    if (existingLead) {
      return NextResponse.json(
        {
          error: `Duplicate mobile number: "${existingLead.name}" (${existingLead.status}) already uses this 10-digit number.`,
          existingLead: {
            id: existingLead.id,
            name: existingLead.name,
            phone: existingLead.phone,
            status: existingLead.status
          }
        },
        { status: 409 }
      );
    }
  }

  const newLead = {
    id: generateSecureId('lead_'),
    agencyId: ctx.agencyId,
    name: cleanName,
    email: cleanStr(data.email, 100),
    phone: phoneRaw,
    status: cleanStatus,
    source: cleanStr(data.source, 50) || 'Direct',
    leadType: cleanStr(data.leadType, 50) || 'Buyer',
    leadPurpose: cleanStr(data.leadPurpose || data.purpose, 30),
    purpose: cleanStr(data.purpose || data.leadPurpose, 30),
    propertyTypeNeeded: cleanStr(data.propertyTypeNeeded, 80),
    bhkNeeded: Array.isArray(data.bhkNeeded) ? sanitizeStringArray(data.bhkNeeded, 10, 30) : cleanStr(data.bhkNeeded, 60),
    requirement: cleanStr(data.requirement, 500),
    budget: cleanStr(data.budget, 100),
    budgetMin: data.budgetMin !== undefined ? Number(data.budgetMin) || undefined : undefined,
    budgetMax: data.budgetMax !== undefined ? Number(data.budgetMax) || undefined : undefined,
    city: cleanStr(data.city, 100),
    preferredLocalities: Array.isArray(data.preferredLocalities)
      ? sanitizeStringArray(data.preferredLocalities, 15, 80)
      : cleanStr(data.preferredLocalities, 200),
    locationPreference: cleanStr(data.locationPreference, 200),
    urgency: cleanStr(data.urgency, 60),
    priority: cleanStr(data.priority, 50) || 'Medium',
    assignedTo: cleanStr(data.assignedTo, 100) || ctx.user.name || 'Unassigned',
    nextFollowUp: cleanStr(data.nextFollowUp, 50),
    inquiredProperty: cleanStr(data.inquiredProperty, 200),
    properties: sanitizeStringArray(data.properties, 30, 200),
    linkedProperties: sanitizeStringArray(data.linkedProperties, 30, 200),
    notes: cleanStr(data.notes, 1000),
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.leads) ctx.db.leads = [];
  ctx.db.leads.push(newLead as any);
  trackEntityCreate(
    ctx.db,
    ctx.user,
    'Lead',
    newLead.id,
    newLead.name,
    `Captured inquiry via ${newLead.source} • Status: ${newLead.status}${newLead.budget ? ` • Budget: ${newLead.budget}` : ''}`,
    newLead.source
  );
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, lead: newLead });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing lead id' }, { status: 400 });
  }

  if (!ctx.db.leads) ctx.db.leads = [];
  const index = ctx.db.leads.findIndex(l => l.id === data.id && l.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

  const existing = ctx.db.leads[index] as any;
  const beforeLead = { ...existing };

  const updatedLead = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    name: data.name !== undefined ? cleanStr(data.name, 100) || existing.name : existing.name,
    email: data.email !== undefined ? cleanStr(data.email, 100) : existing.email,
    phone: data.phone !== undefined ? cleanStr(data.phone, 30) : existing.phone,
    status: data.status !== undefined ? cleanStr(data.status, 50) : existing.status,
    source: data.source !== undefined ? cleanStr(data.source, 50) : existing.source,
    leadType: data.leadType !== undefined ? cleanStr(data.leadType, 50) : existing.leadType,
    leadPurpose: data.leadPurpose !== undefined ? cleanStr(data.leadPurpose, 30) : existing.leadPurpose,
    purpose: data.purpose !== undefined ? cleanStr(data.purpose, 30) : existing.purpose,
    propertyTypeNeeded: data.propertyTypeNeeded !== undefined ? cleanStr(data.propertyTypeNeeded, 80) : existing.propertyTypeNeeded,
    bhkNeeded:
      data.bhkNeeded !== undefined
        ? Array.isArray(data.bhkNeeded)
          ? sanitizeStringArray(data.bhkNeeded, 10, 30)
          : cleanStr(data.bhkNeeded, 60)
        : existing.bhkNeeded,
    requirement: data.requirement !== undefined ? cleanStr(data.requirement, 500) : existing.requirement,
    budget: data.budget !== undefined ? cleanStr(data.budget, 100) : existing.budget,
    budgetMin: data.budgetMin !== undefined ? Number(data.budgetMin) || undefined : existing.budgetMin,
    budgetMax: data.budgetMax !== undefined ? Number(data.budgetMax) || undefined : existing.budgetMax,
    city: data.city !== undefined ? cleanStr(data.city, 100) : existing.city,
    preferredLocalities:
      data.preferredLocalities !== undefined
        ? Array.isArray(data.preferredLocalities)
          ? sanitizeStringArray(data.preferredLocalities, 15, 80)
          : cleanStr(data.preferredLocalities, 200)
        : existing.preferredLocalities,
    locationPreference: data.locationPreference !== undefined ? cleanStr(data.locationPreference, 200) : existing.locationPreference,
    urgency: data.urgency !== undefined ? cleanStr(data.urgency, 60) : existing.urgency,
    priority: data.priority !== undefined ? cleanStr(data.priority, 50) : existing.priority,
    assignedTo: data.assignedTo !== undefined ? cleanStr(data.assignedTo, 100) : existing.assignedTo,
    nextFollowUp: data.nextFollowUp !== undefined ? cleanStr(data.nextFollowUp, 50) : existing.nextFollowUp,
    inquiredProperty: data.inquiredProperty !== undefined ? cleanStr(data.inquiredProperty, 200) : existing.inquiredProperty,
    properties: data.properties !== undefined ? sanitizeStringArray(data.properties, 30, 200) : existing.properties,
    linkedProperties: data.linkedProperties !== undefined ? sanitizeStringArray(data.linkedProperties, 30, 200) : existing.linkedProperties,
    notes: data.notes !== undefined ? cleanStr(data.notes, 1000) : existing.notes,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.leads[index] = updatedLead;
  trackEntityUpdate(ctx.db, ctx.user, 'Lead', updatedLead.id, updatedLead.name, beforeLead, updatedLead);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, lead: updatedLead });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing lead id' }, { status: 400 });

  if (ctx.db.leads) {
    const deleted = ctx.db.leads.find(l => l.id === id && l.agencyId === ctx.agencyId);
    if (deleted) {
      ctx.db.leads = ctx.db.leads.filter(l => !(l.id === id && l.agencyId === ctx.agencyId));
      archiveDeletedRecord(ctx.db, {
        agencyId: ctx.agencyId,
        userId: ctx.user.id,
        userName: ctx.user.name,
        entityType: 'Lead',
        originalId: deleted.id,
        name: deleted.name,
        record: deleted,
      });
      await saveDb(ctx.db);
    }
  }

  return NextResponse.json({ success: true });
}
