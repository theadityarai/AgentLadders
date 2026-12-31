import { NextResponse } from 'next/server';
import { saveDb } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { appendHistoryEvent } from '@/lib/history';
import { cleanStr, getTrustedOrigin, requireAuth, safeJson } from '@/lib/api-auth';

const ALLOWED_PRIVACY_MODES = new Set(['Public', 'Restricted', 'Private']);

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  try {
    const { data, errorResponse: jsonErr } = await safeJson(req);
    if (jsonErr) return jsonErr;

    const {
      propertyId,
      propertyIds,
      channel,
      privacyMode,
      leadId,
      clientName,
    } = data;

    const targetIds: string[] = Array.isArray(propertyIds)
      ? Array.from(new Set(propertyIds.map((v: unknown) => cleanStr(v, 100)).filter(Boolean)))
      : propertyId
      ? [cleanStr(propertyId, 100)].filter(Boolean)
      : [];

    const matchedLead =
      typeof leadId === 'string' && leadId
        ? (ctx.db.leads || []).find((l: any) => l.id === leadId && l.agencyId === ctx.agencyId)
        : null;

    if (targetIds.length === 0 && !matchedLead) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const origin = getTrustedOrigin();
    const resolvedChannel = cleanStr(channel, 40) || 'WhatsApp';
    const cleanClientName = cleanStr(clientName, 120);
    const validPrivacyMode =
      typeof privacyMode === 'string' && ALLOWED_PRIVACY_MODES.has(privacyMode)
        ? (privacyMode as 'Public' | 'Restricted' | 'Private')
        : undefined;

    ctx.db.sharedLinks = ctx.db.sharedLinks || [];
    ctx.db.activities = ctx.db.activities || [];
    ctx.db.auditLogs = ctx.db.auditLogs || [];

    const matchedProps = targetIds
      .map(id => (ctx.db.properties || []).find(p => p.id === id && p.agencyId === ctx.agencyId))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    if (targetIds.length > 0 && matchedProps.length === 0) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }

    let firstUrl = '';
    let firstToken = '';
    let firstPrivacy = 'Public';
    let firstSharesCount = 0;

    for (const prop of matchedProps) {
      if (!prop.publicToken) {
        prop.publicToken = generateSecureId('tok_', 12);
      }
      if (validPrivacyMode) {
        prop.privacyMode = validPrivacyMode;
      }
      prop.sharesCount = (prop.sharesCount || 0) + 1;

      const publicUrl = `${origin}/p/${prop.publicToken || prop.id}`;
      if (!firstUrl) {
        firstUrl = publicUrl;
        firstToken = prop.publicToken || '';
        firstPrivacy = prop.privacyMode || 'Public';
        firstSharesCount = prop.sharesCount;
      }

      const recipientSuffix = cleanClientName ? ` to ${cleanClientName}` : '';

      ctx.db.sharedLinks.unshift({
        id: generateSecureId('sh_'),
        agencyId: ctx.agencyId,
        propertyId: prop.id,
        propertyTitle: prop.title,
        channel: resolvedChannel as any,
        publicUrl,
        sharedBy: ctx.user.name || 'Agent',
        privacyMode: prop.privacyMode || 'Public',
        createdAt: now,
      });

      ctx.db.activities.unshift({
        id: generateSecureId('act_'),
        agencyId: ctx.agencyId,
        actor: ctx.user.name || 'Agent',
        type: 'Property Share',
        relatedEntity: 'Property',
        relatedId: prop.id,
        summary: `Shared "${prop.title}" via ${resolvedChannel}${recipientSuffix}`,
        details: `Channel: ${resolvedChannel}${recipientSuffix}, Privacy Mode: ${prop.privacyMode || 'Public'}, Link: ${publicUrl}`,
        createdAt: now,
      });

      ctx.db.auditLogs.unshift({
        id: generateSecureId('aud_'),
        agencyId: ctx.agencyId,
        userId: ctx.user.id,
        userName: ctx.user.name || 'Agent',
        action: 'SHARE',
        entity: 'Property',
        entityId: prop.id,
        details: `Shared property "${prop.title}" via ${resolvedChannel}${recipientSuffix}`,
        createdAt: now,
      });

      appendHistoryEvent(ctx.db, {
        agencyId: ctx.agencyId,
        entityType: 'Property',
        entityId: prop.id,
        entityTitle: prop.title,
        action: 'SHARED',
        title: `Shared via ${resolvedChannel}${recipientSuffix}`,
        description: `Shared public property link (${prop.privacyMode || 'Public'} mode) • ${publicUrl}`,
        actorName: ctx.user.name || 'Agent',
        actorId: ctx.user.id,
        source: resolvedChannel,
        syncAuditLog: false,
      });
    }

    if (matchedLead) {
      const propNames = matchedProps.map(p => p.title);
      appendHistoryEvent(ctx.db, {
        agencyId: ctx.agencyId,
        entityType: 'Lead',
        entityId: matchedLead.id,
        entityTitle: matchedLead.name,
        action: 'SHARED',
        title:
          propNames.length > 0
            ? `Shared ${propNames.length} ${propNames.length === 1 ? 'Property' : 'Properties'} via ${resolvedChannel}`
            : `Sent Follow-up via ${resolvedChannel}`,
        description:
          propNames.length > 0
            ? `Sent showcase links to ${matchedLead.name}: ${propNames.join(', ')}`
            : `Sent WhatsApp follow-up message to ${matchedLead.name}`,
        actorName: ctx.user.name || 'Agent',
        actorId: ctx.user.id,
        source: resolvedChannel,
        syncAuditLog: false,
      });
    }

    await saveDb(ctx.db);

    return NextResponse.json({
      success: true,
      publicUrl: firstUrl,
      sharesCount: firstSharesCount,
      publicToken: firstToken,
      privacyMode: firstPrivacy,
      sharedPropertyCount: matchedProps.length,
    });
  } catch (err) {
    console.error('Failed to record share:', err);
    return NextResponse.json({ error: 'Failed to record share.' }, { status: 500 });
  }
}
