import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.owners || []).filter(o => o.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyOwners = (ctx.db.owners || []).filter(o => o.agencyId === ctx.agencyId);
  return NextResponse.json({ owners: agencyOwners });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const cleanName = cleanStr(data.name, 100);
  if (!cleanName) {
    return NextResponse.json({ error: 'Owner / landlord name is required.' }, { status: 400 });
  }
  const phoneRaw = cleanStr(data.phone, 30);
  const cleanPhone = phoneRaw.replace(/\D/g, '').slice(-10);
  if (!phoneRaw || cleanPhone.length !== 10) {
    return NextResponse.json({ error: 'A valid 10-digit mobile number is required.' }, { status: 400 });
  }

  const newOwner = {
    id: generateSecureId('owner_'),
    agencyId: ctx.agencyId,
    name: cleanName,
    email: cleanStr(data.email, 100),
    phone: phoneRaw,
    propertiesCount: Math.max(1, parseInt(String(data.propertiesCount ?? ''), 10) || 1),
    ownerType: cleanStr(data.ownerType, 50) || 'Individual Owner',
    ownershipShare: cleanStr(data.ownershipShare, 20) || '100%',
    primaryProperty: cleanStr(data.primaryProperty, 200),
    taxId: cleanStr(data.taxId, 50),
    notes: cleanStr(data.notes, 1000),
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.owners) ctx.db.owners = [];
  ctx.db.owners.push(newOwner as any);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, owner: newOwner });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing owner id' }, { status: 400 });
  }

  if (!ctx.db.owners) ctx.db.owners = [];
  const index = ctx.db.owners.findIndex(o => o.id === data.id && o.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Owner not found' }, { status: 404 });

  const existing = ctx.db.owners[index] as any;
  const updatedOwner = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    name: data.name !== undefined ? cleanStr(data.name, 100) || existing.name : existing.name,
    email: data.email !== undefined ? cleanStr(data.email, 100) : existing.email,
    phone: data.phone !== undefined ? cleanStr(data.phone, 30) : existing.phone,
    ownerType: data.ownerType !== undefined ? cleanStr(data.ownerType, 50) : existing.ownerType,
    ownershipShare: data.ownershipShare !== undefined ? cleanStr(data.ownershipShare, 20) : existing.ownershipShare,
    primaryProperty: data.primaryProperty !== undefined ? cleanStr(data.primaryProperty, 200) : existing.primaryProperty,
    taxId: data.taxId !== undefined ? cleanStr(data.taxId, 50) : existing.taxId,
    notes: data.notes !== undefined ? cleanStr(data.notes, 1000) : existing.notes,
    propertiesCount: data.propertiesCount !== undefined ? Math.max(1, parseInt(String(data.propertiesCount), 10) || 1) : existing.propertiesCount,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.owners[index] = updatedOwner;
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, owner: updatedOwner });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing owner id' }, { status: 400 });

  if (ctx.db.owners) {
    ctx.db.owners = ctx.db.owners.filter(o => !(o.id === id && o.agencyId === ctx.agencyId));
    await saveDb(ctx.db);
  }

  return NextResponse.json({ success: true });
}
