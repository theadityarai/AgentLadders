import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';
import crypto from 'crypto';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.payments || []).filter(p => p.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyPayments = (ctx.db.payments || []).filter(p => p.agencyId === ctx.agencyId);
  return NextResponse.json({ payments: agencyPayments });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ financial: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const newPayment = {
    id: generateSecureId('pay_'),
    agencyId: ctx.agencyId,
    reference: cleanStr(data.reference, 100) || `TXN-${crypto.randomInt(100000, 1000000)}`,
    invoiceNumber: cleanStr(data.invoiceNumber, 50) || 'INV-GENERAL',
    amount: Math.max(0, parseFloat(String(data.amount ?? '0')) || 0),
    method: cleanStr(data.method, 50) || 'Bank Transfer',
    paymentDate: cleanStr(data.paymentDate, 50) || new Date().toISOString().split('T')[0],
    payerName: cleanStr(data.payerName, 100),
    notes: cleanStr(data.notes, 500),
    status: cleanStr(data.status, 50) || 'Completed',
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.payments) ctx.db.payments = [];
  ctx.db.payments.push(newPayment as any);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, payment: newPayment });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ financial: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing payment id' }, { status: 400 });
  }

  if (!ctx.db.payments) ctx.db.payments = [];
  const index = ctx.db.payments.findIndex(p => p.id === data.id && p.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Payment not found' }, { status: 404 });

  const existing = ctx.db.payments[index] as any;
  const updatedPayment = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    invoiceNumber: data.invoiceNumber !== undefined ? cleanStr(data.invoiceNumber, 50) : existing.invoiceNumber,
    method: data.method !== undefined ? cleanStr(data.method, 50) : existing.method,
    paymentDate: data.paymentDate !== undefined ? cleanStr(data.paymentDate, 50) : existing.paymentDate,
    status: data.status !== undefined ? cleanStr(data.status, 50) : existing.status,
    payerName: data.payerName !== undefined ? cleanStr(data.payerName, 100) : existing.payerName,
    notes: data.notes !== undefined ? cleanStr(data.notes, 500) : existing.notes,
    reference: data.reference !== undefined ? cleanStr(data.reference, 100) : existing.reference,
    amount: data.amount !== undefined ? Math.max(0, parseFloat(String(data.amount)) || 0) : existing.amount,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.payments[index] = updatedPayment;
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, payment: updatedPayment });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ financial: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing payment id' }, { status: 400 });

  if (ctx.db.payments) {
    ctx.db.payments = ctx.db.payments.filter(p => !(p.id === id && p.agencyId === ctx.agencyId));
    await saveDb(ctx.db);
  }

  return NextResponse.json({ success: true });
}
