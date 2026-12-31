import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson, sanitizeMediaUrl } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.listings || []).filter(l => l.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyListings = (ctx.db.listings || []).filter(l => l.agencyId === ctx.agencyId);
  return NextResponse.json({ listings: agencyListings });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const newListing = {
    id: generateSecureId('list_'),
    agencyId: ctx.agencyId,
    title: cleanStr(data.title, 150) || 'New Listing',
    platform: cleanStr(data.platform, 80) || 'Property Portal',
    status: cleanStr(data.status, 50) || 'Active',
    views: Math.max(0, parseInt(String(data.views ?? '0'), 10) || 0),
    price: Math.max(0, parseFloat(String(data.price ?? '0')) || 0),
    externalUrl: sanitizeMediaUrl(data.externalUrl, false),
    featured: Boolean(data.featured),
    expiryDate: cleanStr(data.expiryDate, 50) || new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.listings) ctx.db.listings = [];
  ctx.db.listings.push(newListing as any);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, listing: newListing });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing listing id' }, { status: 400 });
  }

  if (!ctx.db.listings) ctx.db.listings = [];
  const index = ctx.db.listings.findIndex(l => l.id === data.id && l.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Listing not found' }, { status: 404 });

  const existing = ctx.db.listings[index] as any;
  const updatedListing = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    title: data.title !== undefined ? cleanStr(data.title, 150) : existing.title,
    platform: data.platform !== undefined ? cleanStr(data.platform, 80) : existing.platform,
    status: data.status !== undefined ? cleanStr(data.status, 50) : existing.status,
    externalUrl: data.externalUrl !== undefined ? sanitizeMediaUrl(data.externalUrl, false) : existing.externalUrl,
    featured: data.featured !== undefined ? Boolean(data.featured) : existing.featured,
    expiryDate: data.expiryDate !== undefined ? cleanStr(data.expiryDate, 50) : existing.expiryDate,
    price: data.price !== undefined ? Math.max(0, parseFloat(String(data.price)) || 0) : existing.price,
    views: data.views !== undefined ? Math.max(0, parseInt(String(data.views), 10) || 0) : existing.views,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.listings[index] = updatedListing;
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, listing: updatedListing });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing listing id' }, { status: 400 });

  if (ctx.db.listings) {
    ctx.db.listings = ctx.db.listings.filter(l => !(l.id === id && l.agencyId === ctx.agencyId));
    await saveDb(ctx.db);
  }

  return NextResponse.json({ success: true });
}

