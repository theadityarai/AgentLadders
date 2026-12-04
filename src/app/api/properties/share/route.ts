import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { generateSecureId } from '@/lib/sanitize';
import { appendHistoryEvent } from '@/lib/history';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDb();
  const user = db.users.find(u => u.id === (session.user as any).id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  try {
    const data = await req.json();
    const {
      propertyId,
      propertyIds,
      channel,
      privacyMode,
      leadId,
      clientName,
    } = data;

    const targetIds: string[] = Array.isArray(propertyIds)
      ? Array.from(new Set(propertyIds.map((v: unknown) => String(v)).filter(Boolean)))
      : (propertyId ? [String(propertyId)] : []);

    const matchedLead = leadId
      ? (db.leads || []).find((l: any) => l.id === leadId && l.agencyId === user.agencyId)
      : null;

    if (targetIds.length === 0 && !matchedLead) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const host = req.headers.get('host') || 'localhost:3000';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    const resolvedChannel = channel || 'WhatsApp';

    db.sharedLinks = db.sharedLinks || [];
    db.activities = db.activities || [];
    db.auditLogs = db.auditLogs || [];

    const matchedProps = targetIds
      .map(id => (db.properties || []).find(p => p.id === id && p.agencyId === user.agencyId))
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
      if (privacyMode) {
        prop.privacyMode = privacyMode;
      }
      prop.sharesCount = (prop.sharesCount || 0) + 1;

      const publicUrl = `${protocol}://${host}/p/${prop.publicToken || prop.id}`;
      if (!firstUrl) {
        firstUrl = publicUrl;
        firstToken = prop.publicToken || '';
        firstPrivacy = prop.privacyMode || 'Public';
        firstSharesCount = prop.sharesCount;
      }

      const recipientSuffix = clientName ? ` to ${clientName}` : '';

      db.sharedLinks.unshift({
        id: generateSecureId('sh_'),
        agencyId: user.agencyId,
        propertyId: prop.id,
        propertyTitle: prop.title,
        channel: resolvedChannel,
        publicUrl,
        sharedBy: user.name || 'Agent',
        privacyMode: prop.privacyMode || 'Public',
        createdAt: now
      });

      db.activities.unshift({
        id: generateSecureId('act_'),
        agencyId: user.agencyId,
        actor: user.name || 'Agent',
        type: 'Property Share',
        relatedEntity: 'Property',
        relatedId: prop.id,
        summary: `Shared "${prop.title}" via ${resolvedChannel}${recipientSuffix}`,
        details: `Channel: ${resolvedChannel}${recipientSuffix}, Privacy Mode: ${prop.privacyMode || 'Public'}, Link: ${publicUrl}`,
        createdAt: now
      });

      db.auditLogs.unshift({
        id: generateSecureId('aud_'),
        agencyId: user.agencyId,
        userId: user.id,
        userName: user.name || 'Agent',
        action: 'SHARE',
        entity: 'Property',
        entityId: prop.id,
        details: `Shared property "${prop.title}" via ${resolvedChannel}${recipientSuffix}`,
        createdAt: now
      });

      appendHistoryEvent(db, {
        agencyId: user.agencyId,
        entityType: 'Property',
        entityId: prop.id,
        entityTitle: prop.title,
        action: 'SHARED',
        title: `Shared via ${resolvedChannel}${recipientSuffix}`,
        description: `Shared public property link (${prop.privacyMode || 'Public'} mode)${publicUrl ? ` • ${publicUrl}` : ''}`,
        actorName: user.name || 'Agent',
        actorId: user.id,
        source: resolvedChannel,
        syncAuditLog: false,
      });
    }

    if (matchedLead) {
      const propNames = matchedProps.map(p => p.title);
      appendHistoryEvent(db, {
        agencyId: user.agencyId,
        entityType: 'Lead',
        entityId: matchedLead.id,
        entityTitle: matchedLead.name,
        action: 'SHARED',
        title: propNames.length > 0
          ? `Shared ${propNames.length} ${propNames.length === 1 ? 'Property' : 'Properties'} via ${resolvedChannel}`
          : `Sent Follow-up via ${resolvedChannel}`,
        description: propNames.length > 0
          ? `Sent showcase links to ${matchedLead.name}: ${propNames.join(', ')}`
          : `Sent WhatsApp follow-up message to ${matchedLead.name}`,
        actorName: user.name || 'Agent',
        actorId: user.id,
        source: resolvedChannel,
        syncAuditLog: false,
      });
    }

    await saveDb(db);

    return NextResponse.json({
      success: true,
      publicUrl: firstUrl,
      sharesCount: firstSharesCount,
      publicToken: firstToken,
      privacyMode: firstPrivacy,
      sharedPropertyCount: matchedProps.length
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: 'Failed to record share: ' + errorMsg }, { status: 500 });
  }
}
