import { NextResponse } from 'next/server';
import { saveDb } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const campaigns = (ctx.db.marketingCampaigns || []).filter(m => m.agencyId === ctx.agencyId);
  return NextResponse.json({ campaigns });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const newCampaign = {
    id: generateSecureId('mkt_'),
    agencyId: ctx.agencyId,
    name: cleanStr(data.name, 150) || 'New Marketing Campaign',
    platform: cleanStr(data.platform, 80) || 'Property Portal',
    status: cleanStr(data.status, 50) || 'Active',
    budget: Math.max(0, Number(data.budget) || 1000),
    spend: Math.max(0, Number(data.spend) || 0),
    leadsGenerated: Math.max(0, Number(data.leadsGenerated) || 0),
    dealsClosed: Math.max(0, Number(data.dealsClosed) || 0),
    utmSource: cleanStr(data.utmSource, 100) || generateSecureId('campaign_', 4),
    startDate: cleanStr(data.startDate, 50) || new Date().toISOString().split('T')[0],
    createdAt: new Date().toISOString(),
  };

  ctx.db.marketingCampaigns = ctx.db.marketingCampaigns || [];
  ctx.db.marketingCampaigns.unshift(newCampaign as any);

  ctx.db.auditLogs = ctx.db.auditLogs || [];
  ctx.db.auditLogs.unshift({
    id: generateSecureId('aud_'),
    agencyId: ctx.agencyId,
    userId: ctx.user.id,
    userName: ctx.user.name || 'Agent',
    action: 'CREATE',
    entity: 'MarketingCampaign',
    entityId: newCampaign.id,
    details: `Created campaign "${newCampaign.name}" on ${newCampaign.platform}`,
    createdAt: new Date().toISOString(),
  });

  await saveDb(ctx.db);
  return NextResponse.json({ success: true, campaign: newCampaign });
}

