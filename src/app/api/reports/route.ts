import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.reports || []).filter(r => r.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyReports = (ctx.db.reports || []).filter(r => r.agencyId === ctx.agencyId);
  return NextResponse.json({ reports: agencyReports });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const newReport = {
    id: generateSecureId('rep_'),
    agencyId: ctx.agencyId,
    name: cleanStr(data.name, 150) || 'Executive Agency Performance Summary',
    type: cleanStr(data.type, 50) || 'Financial',
    frequency: cleanStr(data.frequency, 50) || 'Monthly',
    dateRange: cleanStr(data.dateRange, 50) || 'Last 30 Days',
    format: cleanStr(data.format, 50) || 'PDF Report',
    scope: cleanStr(data.scope, 100) || 'All Teams & Agents',
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.reports) ctx.db.reports = [];
  ctx.db.reports.push(newReport as any);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, report: newReport });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing report id' }, { status: 400 });

  if (ctx.db.reports) {
    ctx.db.reports = ctx.db.reports.filter(r => !(r.id === id && r.agencyId === ctx.agencyId));
    await saveDb(ctx.db);
  }

  return NextResponse.json({ success: true });
}

