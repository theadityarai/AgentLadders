import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.expenses || []).filter(e => e.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyExpenses = (ctx.db.expenses || []).filter(e => e.agencyId === ctx.agencyId);
  return NextResponse.json({ expenses: agencyExpenses });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ financial: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const newExpense = {
    id: generateSecureId('exp_'),
    agencyId: ctx.agencyId,
    category: cleanStr(data.category, 50) || 'Operations',
    description: cleanStr(data.description, 500) || 'Agency Operating Expense',
    amount: Math.max(0, parseFloat(String(data.amount ?? '0')) || 0),
    date: cleanStr(data.date, 50) || new Date().toISOString().split('T')[0],
    vendor: cleanStr(data.vendor, 100),
    paymentMethod: cleanStr(data.paymentMethod, 50) || 'Company Card',
    taxDeductible: Boolean(data.taxDeductible),
    receiptRef: cleanStr(data.receiptRef, 100),
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.expenses) ctx.db.expenses = [];
  ctx.db.expenses.push(newExpense as any);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, expense: newExpense });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ financial: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing expense id' }, { status: 400 });
  }

  if (!ctx.db.expenses) ctx.db.expenses = [];
  const index = ctx.db.expenses.findIndex(e => e.id === data.id && e.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Expense not found' }, { status: 404 });

  const existing = ctx.db.expenses[index] as any;
  const updatedExpense = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    description: data.description !== undefined ? cleanStr(data.description, 500) : existing.description,
    vendor: data.vendor !== undefined ? cleanStr(data.vendor, 100) : existing.vendor,
    category: data.category !== undefined ? cleanStr(data.category, 50) : existing.category,
    date: data.date !== undefined ? cleanStr(data.date, 50) : existing.date,
    paymentMethod: data.paymentMethod !== undefined ? cleanStr(data.paymentMethod, 50) : existing.paymentMethod,
    receiptRef: data.receiptRef !== undefined ? cleanStr(data.receiptRef, 100) : existing.receiptRef,
    taxDeductible: data.taxDeductible !== undefined ? Boolean(data.taxDeductible) : existing.taxDeductible,
    amount: data.amount !== undefined ? Math.max(0, parseFloat(String(data.amount)) || 0) : existing.amount,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.expenses[index] = updatedExpense;
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, expense: updatedExpense });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ financial: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing expense id' }, { status: 400 });

  if (ctx.db.expenses) {
    ctx.db.expenses = ctx.db.expenses.filter(e => !(e.id === id && e.agencyId === ctx.agencyId));
    await saveDb(ctx.db);
  }

  return NextResponse.json({ success: true });
}
