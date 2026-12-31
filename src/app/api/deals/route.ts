import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency, archiveDeletedRecord } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { formatINR } from '@/lib/formatters';
import { trackEntityCreate, trackEntityUpdate } from '@/lib/history';
import { cleanStr, requireAuth, safeJson, sanitizeStringArray } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.deals || []).filter(d => d.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyDeals = (ctx.db.deals || []).filter(d => d.agencyId === ctx.agencyId);
  return NextResponse.json({ deals: agencyDeals });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const cleanTitle = cleanStr(data.title, 200);
  const cleanClient = cleanStr(data.clientName, 100);
  const amt = parseFloat(String(data.amount ?? ''));
  const cleanStage = cleanStr(data.stage, 50);

  if (!cleanTitle) return NextResponse.json({ error: 'Deal title / mandate name is required.' }, { status: 400 });
  if (!cleanClient) return NextResponse.json({ error: 'Client name is required for this deal.' }, { status: 400 });
  if (Number.isNaN(amt) || amt <= 0) return NextResponse.json({ error: 'Deal transaction value must be greater than ₹0.' }, { status: 400 });
  if (!cleanStage) return NextResponse.json({ error: 'Deal pipeline stage is required.' }, { status: 400 });

  const rawProb = data.probability !== undefined ? parseInt(String(data.probability), 10) : 50;
  const clampedProb = Number.isNaN(rawProb) ? 50 : Math.min(100, Math.max(0, rawProb));
  const cleanProps = sanitizeStringArray(data.properties, 20, 200);
  const propName = cleanStr(data.propertyName, 200) || (cleanProps.length > 0 ? cleanProps[0] : '');

  const newDeal = {
    id: generateSecureId('deal_'),
    agencyId: ctx.agencyId,
    title: cleanTitle,
    propertyId: cleanStr(data.propertyId, 100),
    propertyName: propName,
    properties: cleanProps.length > 0 ? cleanProps : propName ? [propName] : [],
    leadId: cleanStr(data.leadId, 100),
    clientName: cleanClient,
    clientPhone: cleanStr(data.clientPhone, 30),
    dealType: cleanStr(data.dealType, 100) || 'Sale Acquisition',
    amount: Math.max(0, amt),
    dealValue: Math.max(0, amt),
    stage: cleanStage,
    probability: clampedProb,
    commissionRate: cleanStr(data.commissionRate, 50) || '2%',
    commissionAmount: Math.max(0, parseFloat(String(data.commissionAmount ?? '')) || amt * 0.02),
    coBrokerName: cleanStr(data.coBrokerName, 100),
    coBrokerSplitPct: data.coBrokerSplitPct !== undefined ? Math.min(100, Math.max(0, Number(data.coBrokerSplitPct) || 0)) : undefined,
    assignedBroker: cleanStr(data.assignedBroker, 100) || ctx.user.name || 'Assigned Advisor',
    expectedCloseDate: cleanStr(data.expectedCloseDate, 50) || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: cleanStr(data.notes, 1000),
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.deals) ctx.db.deals = [];
  ctx.db.deals.push(newDeal as any);
  trackEntityCreate(
    ctx.db,
    ctx.user,
    'Deal',
    newDeal.id,
    newDeal.title,
    `Created mandate for ${newDeal.clientName} at stage "${newDeal.stage}" (${formatINR(newDeal.amount)})`
  );
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, deal: newDeal });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing deal id' }, { status: 400 });
  }

  if (!ctx.db.deals) ctx.db.deals = [];
  const index = ctx.db.deals.findIndex(d => d.id === data.id && d.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Deal not found' }, { status: 404 });

  const existing = ctx.db.deals[index] as any;
  const beforeDeal = { ...existing };

  const rawProb = data.probability !== undefined ? parseInt(String(data.probability), 10) : existing.probability;
  const nextProb = Number.isNaN(rawProb) ? existing.probability ?? 50 : Math.min(100, Math.max(0, rawProb));
  const nextAmount = data.amount !== undefined ? Math.max(0, parseFloat(String(data.amount)) || 0) : existing.amount;
  const cleanProps = data.properties !== undefined ? sanitizeStringArray(data.properties, 20, 200) : existing.properties;
  const nextPropName =
    data.propertyName !== undefined
      ? cleanStr(data.propertyName, 200)
      : data.properties !== undefined && Array.isArray(cleanProps) && cleanProps.length > 0
      ? cleanProps[0]
      : existing.propertyName;

  const updatedDeal = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    title: data.title !== undefined ? cleanStr(data.title, 200) || existing.title : existing.title,
    clientName: data.clientName !== undefined ? cleanStr(data.clientName, 100) || existing.clientName : existing.clientName,
    clientPhone: data.clientPhone !== undefined ? cleanStr(data.clientPhone, 30) : existing.clientPhone,
    stage: data.stage !== undefined ? cleanStr(data.stage, 50) : existing.stage,
    dealType: data.dealType !== undefined ? cleanStr(data.dealType, 100) : existing.dealType,
    commissionRate: data.commissionRate !== undefined ? cleanStr(data.commissionRate, 50) : existing.commissionRate,
    commissionAmount: data.commissionAmount !== undefined ? Math.max(0, Number(data.commissionAmount) || 0) : existing.commissionAmount,
    assignedBroker: data.assignedBroker !== undefined ? cleanStr(data.assignedBroker, 100) : existing.assignedBroker,
    expectedCloseDate: data.expectedCloseDate !== undefined ? cleanStr(data.expectedCloseDate, 50) : existing.expectedCloseDate,
    notes: data.notes !== undefined ? cleanStr(data.notes, 1000) : existing.notes,
    amount: nextAmount,
    dealValue: nextAmount,
    probability: nextProb,
    propertyName: nextPropName,
    properties: cleanProps,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.deals[index] = updatedDeal;
  trackEntityUpdate(ctx.db, ctx.user, 'Deal', updatedDeal.id, updatedDeal.title, beforeDeal, updatedDeal);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, deal: updatedDeal });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing deal id' }, { status: 400 });

  if (ctx.db.deals) {
    const deleted = ctx.db.deals.find(d => d.id === id && d.agencyId === ctx.agencyId);
    if (deleted) {
      ctx.db.deals = ctx.db.deals.filter(d => !(d.id === id && d.agencyId === ctx.agencyId));
      archiveDeletedRecord(ctx.db, {
        agencyId: ctx.agencyId,
        userId: ctx.user.id,
        userName: ctx.user.name,
        entityType: 'Deal',
        originalId: deleted.id,
        name: deleted.title,
        record: deleted,
      });
      await saveDb(ctx.db);
    }
  }

  return NextResponse.json({ success: true });
}
