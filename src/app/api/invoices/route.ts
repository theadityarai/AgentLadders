import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { formatINR } from '@/lib/formatters';
import { appendHistoryEvent, trackEntityCreate, trackEntityUpdate } from '@/lib/history';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

function sanitizeInvoiceItems(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((it: any) => {
      if (!it || typeof it !== 'object') return null;
      const desc = cleanStr(it.description, 250);
      const amt = parseFloat(String(it.amount ?? '0'));
      if (!desc || Number.isNaN(amt) || amt <= 0) return null;
      return {
        description: desc,
        sacCode: it.sacCode ? cleanStr(it.sacCode, 20) : undefined,
        amount: amt,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
}

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.invoices || []).filter(i => i.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyInvoices = (ctx.db.invoices || []).filter(i => i.agencyId === ctx.agencyId);
  return NextResponse.json({ invoices: agencyInvoices });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ financial: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const clientName = cleanStr(data.clientName, 100);
  if (!clientName || clientName.length < 2) {
    return NextResponse.json({ error: 'Client / Bill To Name is required (minimum 2 characters).' }, { status: 400 });
  }

  const clientPhone = cleanStr(data.clientPhone, 30);
  const digitsOnly = clientPhone.replace(/\D/g, '').slice(-10);
  if (!clientPhone || digitsOnly.length !== 10) {
    return NextResponse.json({ error: 'A valid 10-digit mobile number for the client is required.' }, { status: 400 });
  }

  const validItems = sanitizeInvoiceItems(data.items);
  if (validItems.length === 0) {
    return NextResponse.json(
      { error: 'At least one line item with a description and taxable amount greater than ₹0 is required.' },
      { status: 400 }
    );
  }

  const baseAmount = parseFloat(String(data.amount ?? '')) || validItems.reduce((s, i) => s + i.amount, 0);
  const totalAmount = data.totalAmount !== undefined ? parseFloat(String(data.totalAmount)) : baseAmount * 1.18;
  if (Number.isNaN(totalAmount) || totalAmount <= 0) {
    return NextResponse.json({ error: 'Total invoice payable amount must be greater than ₹0.' }, { status: 400 });
  }

  const newInvoice = {
    id: generateSecureId('inv_'),
    agencyId: ctx.agencyId,
    number: cleanStr(data.number, 40) || `INV-${Date.now().toString().slice(-4)}`,
    clientName,
    clientPhone,
    clientEmail: cleanStr(data.clientEmail, 80),
    clientAddress: cleanStr(data.clientAddress, 250),
    clientGstin: cleanStr(data.clientGstin, 30).toUpperCase(),
    amount: baseAmount,
    totalAmount,
    taxType: cleanStr(data.taxType, 30) || 'none',
    status: cleanStr(data.status, 40) || 'Pending',
    dueDate: cleanStr(data.dueDate, 40) || new Date(Date.now() + 86400000 * 14).toISOString().split('T')[0],
    dealRef: cleanStr(data.dealRef, 200),
    issueDate: cleanStr(data.issueDate, 40) || new Date().toISOString().split('T')[0],
    taxRate: data.taxRate !== undefined && data.taxRate !== 'none' && data.taxRate !== '' ? Number(data.taxRate) || 0 : 0,
    items: validItems,
    notes: cleanStr(data.notes, 1000),
    paymentDetails: data.paymentDetails && typeof data.paymentDetails === 'object' ? data.paymentDetails : undefined,
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.invoices) ctx.db.invoices = [];
  ctx.db.invoices.push(newInvoice as any);
  trackEntityCreate(
    ctx.db,
    ctx.user,
    'Invoice',
    newInvoice.id,
    `${newInvoice.number} (${newInvoice.clientName})`,
    `Issued to ${newInvoice.clientName} for ${formatINR(newInvoice.totalAmount)} (Status: ${newInvoice.status})`
  );
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, invoice: newInvoice });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ financial: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing invoice id' }, { status: 400 });
  }

  if (!ctx.db.invoices) ctx.db.invoices = [];
  const index = ctx.db.invoices.findIndex(i => i.id === data.id && i.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });

  const existing = ctx.db.invoices[index] as any;
  const beforeInvoice = { ...existing };

  if (data.clientName !== undefined) {
    const trimmed = cleanStr(data.clientName, 100);
    if (!trimmed || trimmed.length < 2) {
      return NextResponse.json({ error: 'Client / Bill To Name is required (minimum 2 characters).' }, { status: 400 });
    }
  }

  if (data.clientPhone !== undefined) {
    const phoneTrimmed = cleanStr(data.clientPhone, 30);
    const digitsOnly = phoneTrimmed.replace(/\D/g, '').slice(-10);
    if (!phoneTrimmed || digitsOnly.length !== 10) {
      return NextResponse.json({ error: 'A valid 10-digit mobile number for the client is required.' }, { status: 400 });
    }
  }

  const nextItems = data.items !== undefined ? sanitizeInvoiceItems(data.items) : existing.items;
  const baseAmount = data.amount !== undefined ? parseFloat(String(data.amount)) || 0 : existing.amount;
  const totalAmount =
    data.totalAmount !== undefined
      ? parseFloat(String(data.totalAmount))
      : existing.totalAmount || baseAmount * 1.18;

  if (Number.isNaN(totalAmount) || totalAmount <= 0) {
    return NextResponse.json({ error: 'Total invoice payable amount must be greater than ₹0.' }, { status: 400 });
  }

  const updatedInvoice = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    number: data.number !== undefined ? cleanStr(data.number, 40) : existing.number,
    status: data.status !== undefined ? cleanStr(data.status, 40) : existing.status,
    dueDate: data.dueDate !== undefined ? cleanStr(data.dueDate, 40) : existing.dueDate,
    issueDate: data.issueDate !== undefined ? cleanStr(data.issueDate, 40) : existing.issueDate,
    clientName: data.clientName !== undefined ? cleanStr(data.clientName, 100) : existing.clientName,
    clientPhone: data.clientPhone !== undefined ? cleanStr(data.clientPhone, 30) : existing.clientPhone,
    clientEmail: data.clientEmail !== undefined ? cleanStr(data.clientEmail, 80) : existing.clientEmail,
    clientAddress: data.clientAddress !== undefined ? cleanStr(data.clientAddress, 250) : existing.clientAddress,
    clientGstin: data.clientGstin !== undefined ? cleanStr(data.clientGstin, 30).toUpperCase() : existing.clientGstin,
    dealRef: data.dealRef !== undefined ? cleanStr(data.dealRef, 200) : existing.dealRef,
    notes: data.notes !== undefined ? cleanStr(data.notes, 1000) : existing.notes,
    amount: baseAmount,
    totalAmount: Number.isNaN(totalAmount) ? baseAmount : totalAmount,
    taxType: data.taxType !== undefined ? cleanStr(data.taxType, 30) : existing.taxType || 'none',
    taxRate:
      data.taxRate !== undefined
        ? data.taxRate !== 'none' && data.taxRate !== ''
          ? Number(data.taxRate) || 0
          : 0
        : existing.taxRate ?? 0,
    items: nextItems,
    paymentDetails: data.paymentDetails !== undefined ? data.paymentDetails : existing.paymentDetails,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.invoices[index] = updatedInvoice;
  trackEntityUpdate(
    ctx.db,
    ctx.user,
    'Invoice',
    updatedInvoice.id,
    `${updatedInvoice.number} (${updatedInvoice.clientName})`,
    beforeInvoice,
    updatedInvoice
  );
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, invoice: updatedInvoice });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ financial: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing invoice id' }, { status: 400 });

  if (ctx.db.invoices) {
    const deleted = ctx.db.invoices.find(i => i.id === id && i.agencyId === ctx.agencyId);
    if (deleted) {
      ctx.db.invoices = ctx.db.invoices.filter(i => !(i.id === id && i.agencyId === ctx.agencyId));
      appendHistoryEvent(ctx.db, {
        agencyId: ctx.agencyId,
        entityType: 'Invoice',
        entityId: deleted.id,
        entityTitle: `${deleted.number} (${deleted.clientName})`,
        action: 'DELETED',
        title: 'Invoice deleted',
        description: `Invoice #${deleted.number} for ${deleted.clientName} deleted by ${ctx.user.name || 'Agent'}.`,
        actorName: ctx.user.name || 'Agent',
        actorId: ctx.user.id,
      });
      await saveDb(ctx.db);
    }
  }

  return NextResponse.json({ success: true });
}
