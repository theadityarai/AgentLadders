import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.brokers || []).filter(b => b.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyBrokers = (ctx.db.brokers || []).filter(b => b.agencyId === ctx.agencyId);
  return NextResponse.json({ brokers: agencyBrokers });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const newBroker = {
    id: generateSecureId('broker_'),
    agencyId: ctx.agencyId,
    name: cleanStr(data.name, 100) || 'New Broker',
    agency: cleanStr(data.agency, 100) || 'External Agency',
    commissionSplit: cleanStr(data.commissionSplit, 50) || '70/30',
    phone: cleanStr(data.phone, 30),
    email: cleanStr(data.email, 100),
    licenseNumber: cleanStr(data.licenseNumber, 50),
    territory: cleanStr(data.territory, 100) || 'Metropolitan Luxury',
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.brokers) ctx.db.brokers = [];
  ctx.db.brokers.push(newBroker as any);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, broker: newBroker });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing broker id' }, { status: 400 });
  }

  if (!ctx.db.brokers) ctx.db.brokers = [];
  const index = ctx.db.brokers.findIndex(b => b.id === data.id && b.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Broker not found' }, { status: 404 });

  const existing = ctx.db.brokers[index] as any;
  const updatedBroker = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    name: data.name !== undefined ? cleanStr(data.name, 100) : existing.name,
    agency: data.agency !== undefined ? cleanStr(data.agency, 100) : existing.agency,
    commissionSplit: data.commissionSplit !== undefined ? cleanStr(data.commissionSplit, 50) : existing.commissionSplit,
    phone: data.phone !== undefined ? cleanStr(data.phone, 30) : existing.phone,
    email: data.email !== undefined ? cleanStr(data.email, 100) : existing.email,
    licenseNumber: data.licenseNumber !== undefined ? cleanStr(data.licenseNumber, 50) : existing.licenseNumber,
    territory: data.territory !== undefined ? cleanStr(data.territory, 100) : existing.territory,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.brokers[index] = updatedBroker;
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, broker: updatedBroker });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing broker id' }, { status: 400 });

  if (ctx.db.brokers) {
    ctx.db.brokers = ctx.db.brokers.filter(b => !(b.id === id && b.agencyId === ctx.agencyId));
    await saveDb(ctx.db);
  }

  return NextResponse.json({ success: true });
}
