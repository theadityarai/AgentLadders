import { NextResponse } from 'next/server';
import { saveDb } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const activities = (ctx.db.activities || []).filter(a => a.agencyId === ctx.agencyId);
  return NextResponse.json({ activities });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const newActivity = {
    id: generateSecureId('act_'),
    agencyId: ctx.agencyId,
    actor: cleanStr(ctx.user.name, 100) || 'Agent',
    type: cleanStr(data.type, 50) || 'Call',
    relatedEntity: cleanStr(data.relatedEntity, 50) || 'Lead',
    relatedId: cleanStr(data.relatedId, 100),
    summary: cleanStr(data.summary, 200) || 'Interaction logged',
    details: cleanStr(data.details, 1000),
    createdAt: new Date().toISOString(),
  };

  ctx.db.activities = ctx.db.activities || [];
  ctx.db.activities.unshift(newActivity as any);

  await saveDb(ctx.db);
  return NextResponse.json({ success: true, activity: newActivity });
}

