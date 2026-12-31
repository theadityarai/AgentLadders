import { NextResponse } from 'next/server';
import { saveDb } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { requireAuth, safeJson } from '@/lib/api-auth';

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ superAdmin: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const targetAgencyId = typeof data.targetAgencyId === 'string' ? data.targetAgencyId.trim() : '';
  if (!targetAgencyId) {
    return NextResponse.json({ error: 'targetAgencyId is required' }, { status: 400 });
  }

  const targetAgency = ctx.db.agencies.find((a: any) => a.id === targetAgencyId);
  if (!targetAgency) {
    return NextResponse.json({ error: 'Target agency not found' }, { status: 404 });
  }

  ctx.user.agencyId = targetAgencyId;

  ctx.db.auditLogs = ctx.db.auditLogs || [];
  ctx.db.auditLogs.unshift({
    id: generateSecureId('aud_'),
    agencyId: targetAgencyId,
    userId: ctx.user.id,
    userName: ctx.user.name || 'Super Admin',
    action: 'UPDATE',
    entity: 'SuperAdminImpersonation',
    entityId: targetAgencyId,
    details: `Super Admin switched active tenant scope to ${targetAgency.name}`,
    createdAt: new Date().toISOString(),
  });

  await saveDb(ctx.db);

  return NextResponse.json({
    success: true,
    agencyId: targetAgencyId,
    agencyName: targetAgency.name,
  });
}
