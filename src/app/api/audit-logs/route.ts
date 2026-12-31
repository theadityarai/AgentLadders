import { NextResponse } from 'next/server';
import { saveDb } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { appendHistoryEvent, HistoryEntityType } from '@/lib/history';
import { requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const auditLogs = (ctx.db.auditLogs || []).filter(a => a.agencyId === ctx.agencyId);
  const recycleBin = (ctx.db.recycleBin || []).filter(r => r.agencyId === ctx.agencyId);

  return NextResponse.json({ auditLogs, recycleBin });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const { action, recycleId } = data;
  if (action === 'restore' && typeof recycleId === 'string' && recycleId) {
    const db = ctx.db;
    const itemIndex = (db.recycleBin || []).findIndex(r => r.id === recycleId && r.agencyId === ctx.agencyId);
    if (itemIndex === -1) {
      return NextResponse.json({ error: 'Item not found in recycle bin' }, { status: 404 });
    }

    const item = db.recycleBin[itemIndex];
    if (item.entityType === 'Lead' && db.leads) {
      if (!db.leads.some(l => l.id === item.originalId)) db.leads.unshift(item.data as any);
    } else if (item.entityType === 'Property' && db.properties) {
      if (!db.properties.some(p => p.id === item.originalId)) db.properties.unshift(item.data as any);
    } else if (item.entityType === 'Deal' && db.deals) {
      if (!db.deals.some(d => d.id === item.originalId)) db.deals.unshift(item.data as any);
    } else if (item.entityType === 'Client' && db.clients) {
      if (!db.clients.some(c => c.id === item.originalId)) db.clients.unshift(item.data as any);
    } else if (item.entityType === 'Document' && db.documents) {
      if (!db.documents.some(doc => doc.id === item.originalId)) db.documents.unshift(item.data as any);
    }

    db.recycleBin.splice(itemIndex, 1);

    db.auditLogs = db.auditLogs || [];
    db.auditLogs.unshift({
      id: generateSecureId('aud_'),
      agencyId: ctx.agencyId,
      userId: ctx.user.id,
      userName: ctx.user.name || 'Agent',
      action: 'RESTORE',
      entity: item.entityType,
      entityId: item.originalId,
      details: `Restored ${item.entityType} "${item.name}" from recycle bin`,
      createdAt: new Date().toISOString(),
    });

    if (['Lead', 'Property', 'Deal', 'Document'].includes(item.entityType)) {
      appendHistoryEvent(db, {
        agencyId: ctx.agencyId,
        entityType: item.entityType as HistoryEntityType,
        entityId: item.originalId,
        entityTitle: item.name,
        action: 'RESTORED',
        title: `${item.entityType} restored from Recycle Bin`,
        description: `Restored to active CRM records by ${ctx.user.name || 'Agent'}.`,
        actorName: ctx.user.name || 'Agent',
        actorId: ctx.user.id,
        source: 'Audit & Recovery',
        syncAuditLog: false,
      });
    }

    await saveDb(db);
    return NextResponse.json({ success: true, message: `Restored ${item.name} successfully.` });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
