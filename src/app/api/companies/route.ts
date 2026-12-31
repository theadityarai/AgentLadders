import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.companies || []).filter(c => c.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyCompanies = (ctx.db.companies || []).filter(c => c.agencyId === ctx.agencyId);
  return NextResponse.json({ companies: agencyCompanies });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const newCompany = {
    id: generateSecureId('comp_'),
    agencyId: ctx.agencyId,
    name: cleanStr(data.name, 120) || 'New Company',
    industry: cleanStr(data.industry, 100) || 'Real Estate',
    website: cleanStr(data.website, 200),
    contactPerson: cleanStr(data.contactPerson, 100),
    phone: cleanStr(data.phone, 30),
    email: cleanStr(data.email, 100),
    address: cleanStr(data.address, 300),
    taxId: cleanStr(data.taxId, 50),
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.companies) ctx.db.companies = [];
  ctx.db.companies.push(newCompany as any);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, company: newCompany });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing company id' }, { status: 400 });
  }

  if (!ctx.db.companies) ctx.db.companies = [];
  const index = ctx.db.companies.findIndex(c => c.id === data.id && c.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Company not found' }, { status: 404 });

  const existing = ctx.db.companies[index] as any;
  const updatedCompany = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    name: data.name !== undefined ? cleanStr(data.name, 120) : existing.name,
    industry: data.industry !== undefined ? cleanStr(data.industry, 100) : existing.industry,
    website: data.website !== undefined ? cleanStr(data.website, 200) : existing.website,
    contactPerson: data.contactPerson !== undefined ? cleanStr(data.contactPerson, 100) : existing.contactPerson,
    phone: data.phone !== undefined ? cleanStr(data.phone, 30) : existing.phone,
    email: data.email !== undefined ? cleanStr(data.email, 100) : existing.email,
    address: data.address !== undefined ? cleanStr(data.address, 300) : existing.address,
    taxId: data.taxId !== undefined ? cleanStr(data.taxId, 50) : existing.taxId,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.companies[index] = updatedCompany;
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, company: updatedCompany });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing company id' }, { status: 400 });

  if (ctx.db.companies) {
    ctx.db.companies = ctx.db.companies.filter(c => !(c.id === id && c.agencyId === ctx.agencyId));
    await saveDb(ctx.db);
  }

  return NextResponse.json({ success: true });
}
