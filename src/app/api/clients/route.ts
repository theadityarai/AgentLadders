import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency, archiveDeletedRecord } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson, sanitizeStringArray } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.clients || []).filter(c => c.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyClients = (ctx.db.clients || []).filter(c => c.agencyId === ctx.agencyId);
  return NextResponse.json({ clients: agencyClients });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const cleanName = cleanStr(data.name, 100);
  if (!cleanName) {
    return NextResponse.json({ error: 'Client name is required.' }, { status: 400 });
  }
  const phoneRaw = cleanStr(data.phone, 30);
  const cleanPhone = phoneRaw.replace(/\D/g, '').slice(-10);
  if (!phoneRaw || cleanPhone.length !== 10) {
    return NextResponse.json({ error: 'A valid 10-digit mobile number is required.' }, { status: 400 });
  }

  const newClient = {
    id: generateSecureId('cli_'),
    agencyId: ctx.agencyId,
    name: cleanName,
    email: cleanStr(data.email, 100),
    phone: phoneRaw,
    type: cleanStr(data.type, 50) || 'Buyer',
    status: cleanStr(data.status, 50) || 'Active',
    requirement: cleanStr(data.requirement, 200),
    budget: cleanStr(data.budget, 50),
    preferredLocation: cleanStr(data.preferredLocation, 150),
    preferredChannel: cleanStr(data.preferredChannel, 50) || 'WhatsApp',
    source: cleanStr(data.source || data.preferredChannel, 80) || 'Direct Inbound',
    assignedManager: cleanStr(data.assignedManager, 100) || ctx.user.name || 'Assigned Advisor',
    inquiredProperty: cleanStr(data.inquiredProperty, 200),
    properties: sanitizeStringArray(data.properties, 30, 200),
    linkedProperties: sanitizeStringArray(data.linkedProperties, 30, 200),
    notes: cleanStr(data.notes, 1000),
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.clients) ctx.db.clients = [];
  ctx.db.clients.push(newClient as any);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, client: newClient });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing client id' }, { status: 400 });
  }

  if (!ctx.db.clients) ctx.db.clients = [];
  const index = ctx.db.clients.findIndex(c => c.id === data.id && c.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Client not found' }, { status: 404 });

  const existing = ctx.db.clients[index] as any;
  const updatedClient = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    name: data.name !== undefined ? cleanStr(data.name, 100) || existing.name : existing.name,
    email: data.email !== undefined ? cleanStr(data.email, 100) : existing.email,
    phone: data.phone !== undefined ? cleanStr(data.phone, 30) : existing.phone,
    type: data.type !== undefined ? cleanStr(data.type, 50) : existing.type,
    status: data.status !== undefined ? cleanStr(data.status, 50) : existing.status,
    requirement: data.requirement !== undefined ? cleanStr(data.requirement, 200) : existing.requirement,
    budget: data.budget !== undefined ? cleanStr(data.budget, 50) : existing.budget,
    preferredLocation: data.preferredLocation !== undefined ? cleanStr(data.preferredLocation, 150) : existing.preferredLocation,
    preferredChannel: data.preferredChannel !== undefined ? cleanStr(data.preferredChannel, 50) : existing.preferredChannel,
    source: data.source !== undefined ? cleanStr(data.source, 80) : existing.source,
    assignedManager: data.assignedManager !== undefined ? cleanStr(data.assignedManager, 100) : existing.assignedManager,
    inquiredProperty: data.inquiredProperty !== undefined ? cleanStr(data.inquiredProperty, 200) : existing.inquiredProperty,
    properties: data.properties !== undefined ? sanitizeStringArray(data.properties, 30, 200) : existing.properties,
    linkedProperties: data.linkedProperties !== undefined ? sanitizeStringArray(data.linkedProperties, 30, 200) : existing.linkedProperties,
    notes: data.notes !== undefined ? cleanStr(data.notes, 1000) : existing.notes,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.clients[index] = updatedClient;
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, client: updatedClient });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing client id' }, { status: 400 });

  if (ctx.db.clients) {
    const deleted = ctx.db.clients.find(c => c.id === id && c.agencyId === ctx.agencyId);
    if (deleted) {
      ctx.db.clients = ctx.db.clients.filter(c => !(c.id === id && c.agencyId === ctx.agencyId));
      archiveDeletedRecord(ctx.db, {
        agencyId: ctx.agencyId,
        userId: ctx.user.id,
        userName: ctx.user.name,
        entityType: 'Client',
        originalId: deleted.id,
        name: deleted.name,
        record: deleted,
      });
      await saveDb(ctx.db);
    }
  }

  return NextResponse.json({ success: true });
}
