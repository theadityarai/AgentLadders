import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { getDb, saveDb } from '@/lib/db';
import { canMutateCRMRecords } from '@/lib/rbac';
import { sanitizeString, generateSecureId } from '@/lib/sanitize';
import { formatINR } from '@/lib/formatters';
import {
  appendHistoryEvent,
  HistoryEntityType,
  RecordHistoryEvent,
} from '@/lib/history';

const VALID_ENTITY_TYPES: HistoryEntityType[] = [
  'Deal',
  'SiteVisit',
  'Property',
  'Lead',
  'Document',
  'Invoice',
  'Task',
];

function isValidEntityType(value: string): value is HistoryEntityType {
  return VALID_ENTITY_TYPES.includes(value as HistoryEntityType);
}

function getEntityRecord(db: any, agencyId: string, entityType: HistoryEntityType, entityId: string) {
  switch (entityType) {
    case 'Deal':
      return (db.deals || []).find((r: any) => r.id === entityId && r.agencyId === agencyId);
    case 'SiteVisit':
      return (db.siteVisits || []).find((r: any) => r.id === entityId && r.agencyId === agencyId);
    case 'Property':
      return (db.properties || []).find((r: any) => r.id === entityId && r.agencyId === agencyId);
    case 'Lead':
      return (db.leads || []).find((r: any) => r.id === entityId && r.agencyId === agencyId);
    case 'Document':
      return (db.documents || []).find((r: any) => r.id === entityId && r.agencyId === agencyId);
    case 'Invoice':
      return (db.invoices || []).find((r: any) => r.id === entityId && r.agencyId === agencyId);
    case 'Task':
      return (db.tasks || []).find((r: any) => r.id === entityId && r.agencyId === agencyId);
    default:
      return null;
  }
}

function getRecordTitle(entityType: HistoryEntityType, record: any): string {
  if (!record) return 'Deleted Record';
  switch (entityType) {
    case 'Deal':
      return record.title || 'Deal';
    case 'SiteVisit':
      return `${record.client || 'Client'} — ${record.property || 'Property Tour'}`;
    case 'Property':
      return record.title || 'Property';
    case 'Lead':
      return record.name || 'Inquiry';
    case 'Document':
      return record.name || 'Document';
    case 'Invoice':
      return record.number ? `${record.number} (${record.clientName || 'Client'})` : (record.clientName || 'Invoice');
    case 'Task':
      return record.title || 'Task';
    default:
      return 'Record';
  }
}

function getRecordSubtitle(entityType: HistoryEntityType, record: any): string {
  if (!record) return 'Archived in Recycle Bin';
  switch (entityType) {
    case 'Deal':
      return `${record.stage || 'Pipeline'} • ${record.amount ? formatINR(Number(record.amount)) : 'Value TBA'}${record.clientName ? ` • ${record.clientName}` : ''}`;
    case 'SiteVisit':
      return `${record.status || 'Scheduled'} • ${record.date || ''} ${record.timeSlot || ''}`.trim();
    case 'Property':
      return `${record.status || 'Available'} • ${record.price ? formatINR(Number(record.price)) : 'Price TBA'}${record.locality ? ` • ${record.locality}` : ''}`;
    case 'Lead':
      return `${record.status || 'New'} • ${record.phone || ''}${record.budget ? ` • ${record.budget}` : ''}`;
    case 'Document':
      return `${record.category || 'General'} • ${record.type || 'PDF'}${record.size ? ` • ${record.size}` : ''}`;
    case 'Invoice':
      return `${record.status || 'Pending'} • ${record.totalAmount || record.amount ? formatINR(Number(record.totalAmount || record.amount)) : '₹0'} • Due ${record.dueDate || 'TBA'}`;
    case 'Task':
      return `${record.status || 'Pending'} • ${record.priority || 'Medium'} Priority • Due ${record.dueDate || 'TBA'}`;
    default:
      return '';
  }
}

export interface UnifiedTimelineEvent extends RecordHistoryEvent {
  isLinked?: boolean;
  linkedLabel?: string;
  isSynthesized?: boolean;
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = await getDb();
  const user = (db.users || []).find((u: any) => u.id === (session.user as any).id);
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const entityTypeParam = searchParams.get('entityType') || '';
  const entityId = searchParams.get('entityId') || '';

  if (!isValidEntityType(entityTypeParam) || !entityId) {
    return NextResponse.json({ error: 'Valid entityType and entityId are required.' }, { status: 400 });
  }

  const agencyId = user.agencyId;
  const entityType = entityTypeParam;
  const record = getEntityRecord(db, agencyId, entityType, entityId);
  const recycleMatch = !record
    ? (db.recycleBin || []).find((r: any) => r.agencyId === agencyId && r.originalId === entityId)
    : null;
  const resolvedRecord = record || (recycleMatch?.data as any) || null;

  const events: UnifiedTimelineEvent[] = [];

  // 1. Direct structured history events
  const explicitEvents = (db.historyEvents || []).filter(
    (e: RecordHistoryEvent) =>
      e.agencyId === agencyId &&
      e.entityType === entityType &&
      e.entityId === entityId
  );
  events.push(...explicitEvents);

  const hasNearbyExplicit = (ts: string, action?: string) => {
    const t = new Date(ts).getTime();
    return explicitEvents.some((ev) => {
      const diff = Math.abs(new Date(ev.createdAt).getTime() - t);
      return diff < 5000 && (!action || ev.action === action);
    });
  };

  // 2. Legacy audit logs for this exact entity (without duplicating synced audit logs)
  const matchingAuditLogs = (db.auditLogs || []).filter((a: any) => {
    if (a.agencyId !== agencyId || a.entityId !== entityId) return false;
    return (
      a.entity === entityType ||
      (entityType === 'SiteVisit' && a.entity === 'Site Visit') ||
      (entityType === 'Lead' && (a.entity === 'Inquiry' || a.entity === 'Lead'))
    );
  });

  for (const log of matchingAuditLogs) {
    const mappedAction =
      log.action === 'CREATE'
        ? 'CREATED'
        : log.action === 'DELETE'
          ? 'DELETED'
          : log.action === 'RESTORE'
            ? 'RESTORED'
            : log.action === 'SHARE'
              ? 'SHARED'
              : 'UPDATED';
    if (hasNearbyExplicit(log.createdAt)) continue;
    events.push({
      id: `aud_${log.id}`,
      agencyId,
      entityType,
      entityId,
      action: mappedAction,
      title:
        mappedAction === 'CREATED'
          ? `${entityType} Created`
          : mappedAction === 'SHARED'
            ? 'Shared Externally'
            : mappedAction === 'DELETED'
              ? 'Moved to Recycle Bin'
              : mappedAction === 'RESTORED'
                ? 'Restored from Recycle Bin'
                : 'Record Updated',
      description: log.details || `${log.action} performed`,
      actorName: log.userName || 'Agent',
      actorId: log.userId,
      source: 'CRM Audit',
      createdAt: log.createdAt,
    });
  }

  // 3. Direct communication timeline activities
  const matchingActivities = (db.activities || []).filter((act: any) => {
    if (act.agencyId !== agencyId) return false;
    if (act.relatedId === entityId) return true;
    return false;
  });

  for (const act of matchingActivities) {
    if (hasNearbyExplicit(act.createdAt)) continue;
    events.push({
      id: `act_${act.id}`,
      agencyId,
      entityType,
      entityId,
      action: act.type === 'Property Share' ? 'SHARED' : 'NOTE_ADDED',
      title: act.summary || `${act.type} Logged`,
      description: act.details || act.summary || '',
      actorName: act.actor || 'Agent',
      source: act.type || 'Timeline',
      createdAt: act.createdAt,
    });
  }

  // 4. Property share records from db.sharedLinks
  if (entityType === 'Property') {
    const shareLinks = (db.sharedLinks || []).filter(
      (s: any) => s.agencyId === agencyId && s.propertyId === entityId
    );
    for (const sh of shareLinks) {
      if (hasNearbyExplicit(sh.createdAt, 'SHARED')) continue;
      events.push({
        id: `sh_${sh.id}`,
        agencyId,
        entityType: 'Property',
        entityId,
        action: 'SHARED',
        title: `Shared via ${sh.channel || 'WhatsApp'}`,
        description: `Public brochure link generated (${sh.privacyMode || 'Public'} mode)${sh.publicUrl ? ` • ${sh.publicUrl}` : ''}`,
        actorName: sh.sharedBy || 'Agent',
        source: sh.channel || 'Share',
        createdAt: sh.createdAt,
      });
    }
  }

  // 5. Synthesized baseline lifecycle events for pre-existing / seeded records
  if (resolvedRecord) {
    const hasCreated = events.some((e) => e.action === 'CREATED');
    const createdTimestamp = resolvedRecord.createdAt || new Date().toISOString();
    if (!hasCreated) {
      const actor =
        resolvedRecord.uploadedBy ||
        resolvedRecord.agentName ||
        resolvedRecord.assignedBroker ||
        resolvedRecord.assignedTo ||
        resolvedRecord.accompaniedBy ||
        user.name ||
        'Agency Team';
      const source = resolvedRecord.isSelfCreated
        ? 'Public Link'
        : resolvedRecord.source || 'CRM';

      let creationDesc = `Initial ${entityType.toLowerCase()} record established in AgentLadders CRM.`;
      if (entityType === 'Deal') {
        creationDesc = `Mandate opened for ${resolvedRecord.clientName || 'Client'} at stage "${resolvedRecord.stage || 'Negotiation'}" (${resolvedRecord.amount ? formatINR(Number(resolvedRecord.amount)) : 'Value TBA'}).`;
      } else if (entityType === 'SiteVisit') {
        creationDesc = `Scheduled for ${resolvedRecord.date || 'upcoming date'} (${resolvedRecord.timeSlot || 'Time TBA'}) at ${resolvedRecord.property || 'property'}.`;
      } else if (entityType === 'Property') {
        creationDesc = `Listed ${resolvedRecord.bhk ? `${resolvedRecord.bhk} ` : ''}${resolvedRecord.type || 'Property'} in ${resolvedRecord.locality || resolvedRecord.location || 'Prime Location'} for ${resolvedRecord.price ? formatINR(Number(resolvedRecord.price)) : 'Price on Request'}.`;
      } else if (entityType === 'Lead') {
        creationDesc = `Inquiry added (${resolvedRecord.leadPurpose || 'Buy'}) via ${resolvedRecord.source || 'Direct'}${resolvedRecord.budget ? ` • Budget: ${resolvedRecord.budget}` : ''}.`;
      } else if (entityType === 'Document') {
        creationDesc = `Stored ${resolvedRecord.size || 'file'} in "${resolvedRecord.category || 'General'}" category${resolvedRecord.relatedTo ? ` linked to ${resolvedRecord.relatedTo}` : ''}.`;
      } else if (entityType === 'Invoice') {
        creationDesc = `Tax invoice #${resolvedRecord.number || entityId} issued to ${resolvedRecord.clientName || 'Client'} for ${resolvedRecord.totalAmount || resolvedRecord.amount ? formatINR(Number(resolvedRecord.totalAmount || resolvedRecord.amount)) : '₹0'}.`;
      } else if (entityType === 'Task') {
        creationDesc = `Assigned to ${resolvedRecord.assignedTo || 'Agent'} • Priority: ${resolvedRecord.priority || 'Medium'} • Due ${resolvedRecord.dueDate || 'TBA'}.`;
      }

      events.push({
        id: `base_create_${entityId}`,
        agencyId,
        entityType,
        entityId,
        action: 'CREATED',
        title:
          entityType === 'SiteVisit'
            ? 'Site visit scheduled'
            : entityType === 'Document'
              ? 'Document uploaded to vault'
              : entityType === 'Invoice'
                ? 'Tax invoice generated'
                : `${entityType} created`,
        description: creationDesc,
        actorName: actor,
        source,
        createdAt: createdTimestamp,
        isSynthesized: true,
      });
    }

    if (
      resolvedRecord.updatedAt &&
      resolvedRecord.updatedAt !== createdTimestamp &&
      !hasNearbyExplicit(resolvedRecord.updatedAt)
    ) {
      events.push({
        id: `base_update_${entityId}`,
        agencyId,
        entityType,
        entityId,
        action: 'UPDATED',
        title: 'Details updated',
        description: `Latest recorded status: ${resolvedRecord.status || resolvedRecord.stage || 'Updated'}`,
        actorName: user.name || 'Agent',
        source: 'CRM',
        createdAt: resolvedRecord.updatedAt,
        isSynthesized: true,
      });
    }

    if (entityType === 'Invoice' && (resolvedRecord.paymentDetails?.paidAt || resolvedRecord.status === 'Paid')) {
      const hasPaymentEvent = events.some((e) => e.action === 'PAYMENT');
      if (!hasPaymentEvent) {
        events.push({
          id: `base_pay_${entityId}`,
          agencyId,
          entityType: 'Invoice',
          entityId,
          action: 'PAYMENT',
          title: 'Payment settled — Marked Paid',
          description: resolvedRecord.paymentDetails
            ? `Mode: ${resolvedRecord.paymentDetails.paymentMode || 'Bank Transfer'}${resolvedRecord.paymentDetails.transactionRef ? ` • Ref: ${resolvedRecord.paymentDetails.transactionRef}` : ''}`
            : 'Invoice marked as Paid in CRM.',
          actorName: user.name || 'Finance',
          source: 'Billing',
          createdAt: resolvedRecord.paymentDetails?.paidAt || resolvedRecord.updatedAt || createdTimestamp,
          isSynthesized: true,
        });
      }
    }
  }

  // 6. Cross-linked CRM activity across Deals, Site Visits, Properties, Leads, Documents, Invoices, Tasks
  const linkedEvents: UnifiedTimelineEvent[] = [];
  if (resolvedRecord) {
    const cleanPhone = (val?: string) => (val ? val.replace(/\D/g, '').slice(-10) : '');
    const recordTitleLower = (resolvedRecord.title || resolvedRecord.name || '').toLowerCase();

    if (entityType === 'Property') {
      (db.siteVisits || [])
        .filter((v: any) => v.agencyId === agencyId && (v.propertyId === entityId || (resolvedRecord.title && v.property === resolvedRecord.title)))
        .forEach((v: any) => {
          linkedEvents.push({
            id: `lnk_vis_${v.id}`,
            agencyId,
            entityType: 'Property',
            entityId,
            action: v.status === 'Completed' ? 'STATUS_CHANGE' : 'NOTE_ADDED',
            title: `Site Visit (${v.status}): ${v.client}`,
            description: `Tour scheduled for ${v.date} (${v.timeSlot || 'Time TBA'}) accompanied by ${v.accompaniedBy || 'Agent'}.`,
            actorName: v.accompaniedBy || 'Agent',
            source: 'Site Visits',
            createdAt: v.updatedAt || v.createdAt || v.date,
            isLinked: true,
            linkedLabel: 'Related Site Visit',
          });
        });

      (db.deals || [])
        .filter((d: any) => d.agencyId === agencyId && (d.propertyId === entityId || (resolvedRecord.title && (d.propertyName === resolvedRecord.title || (Array.isArray(d.properties) && d.properties.includes(resolvedRecord.title))))))
        .forEach((d: any) => {
          linkedEvents.push({
            id: `lnk_deal_${d.id}`,
            agencyId,
            entityType: 'Property',
            entityId,
            action: 'STAGE_CHANGE',
            title: `Deal "${d.title}" — ${d.stage}`,
            description: `Client: ${d.clientName || 'Buyer'} • Value: ${d.amount ? formatINR(Number(d.amount)) : 'TBA'}`,
            actorName: d.assignedBroker || 'Broker',
            source: 'Deals Pipeline',
            createdAt: d.updatedAt || d.createdAt,
            isLinked: true,
            linkedLabel: 'Related Deal',
          });
        });

      (db.documents || [])
        .filter((doc: any) => doc.agencyId === agencyId && recordTitleLower && doc.relatedTo?.toLowerCase().includes(recordTitleLower))
        .forEach((doc: any) => {
          linkedEvents.push({
            id: `lnk_doc_${doc.id}`,
            agencyId,
            entityType: 'Property',
            entityId,
            action: 'CREATED',
            title: `Document: ${doc.name}`,
            description: `${doc.category || 'General'} uploaded by ${doc.uploadedBy || 'Agent'}.`,
            actorName: doc.uploadedBy || 'Agent',
            source: 'Documents Vault',
            createdAt: doc.createdAt,
            isLinked: true,
            linkedLabel: 'Related Document',
          });
        });
    }

    if (entityType === 'Lead') {
      const leadPhone = cleanPhone(resolvedRecord.phone);
      const leadNameLower = (resolvedRecord.name || '').toLowerCase();

      (db.siteVisits || [])
        .filter((v: any) =>
          v.agencyId === agencyId &&
          (v.leadId === entityId ||
            (leadNameLower && v.client?.toLowerCase() === leadNameLower) ||
            (leadPhone && cleanPhone(v.clientPhone) === leadPhone))
        )
        .forEach((v: any) => {
          linkedEvents.push({
            id: `lnk_vis_${v.id}`,
            agencyId,
            entityType: 'Lead',
            entityId,
            action: v.status === 'Completed' ? 'STATUS_CHANGE' : 'NOTE_ADDED',
            title: `Site Visit (${v.status}) at ${v.property}`,
            description: `Date: ${v.date} • ${v.timeSlot || 'Time TBA'}${v.interestLevel ? ` • ${v.interestLevel}` : ''}`,
            actorName: v.accompaniedBy || 'Agent',
            source: 'Site Visits',
            createdAt: v.updatedAt || v.createdAt || v.date,
            isLinked: true,
            linkedLabel: 'Related Site Visit',
          });
        });

      (db.deals || [])
        .filter((d: any) => d.agencyId === agencyId && (d.leadId === entityId || (leadNameLower && d.clientName?.toLowerCase() === leadNameLower)))
        .forEach((d: any) => {
          linkedEvents.push({
            id: `lnk_deal_${d.id}`,
            agencyId,
            entityType: 'Lead',
            entityId,
            action: 'STAGE_CHANGE',
            title: `Deal "${d.title}" — ${d.stage}`,
            description: `Amount: ${d.amount ? formatINR(Number(d.amount)) : 'TBA'} • Property: ${d.propertyName || 'Assigned Asset'}`,
            actorName: d.assignedBroker || 'Broker',
            source: 'Deals Pipeline',
            createdAt: d.updatedAt || d.createdAt,
            isLinked: true,
            linkedLabel: 'Related Deal',
          });
        });

      (db.invoices || [])
        .filter((inv: any) => inv.agencyId === agencyId && leadNameLower && inv.clientName?.toLowerCase() === leadNameLower)
        .forEach((inv: any) => {
          linkedEvents.push({
            id: `lnk_inv_${inv.id}`,
            agencyId,
            entityType: 'Lead',
            entityId,
            action: inv.status === 'Paid' ? 'PAYMENT' : 'CREATED',
            title: `Invoice #${inv.number} (${inv.status})`,
            description: `Amount: ${formatINR(Number(inv.totalAmount || inv.amount || 0))} • Due ${inv.dueDate}`,
            actorName: 'Billing',
            source: 'Invoices',
            createdAt: inv.updatedAt || inv.createdAt,
            isLinked: true,
            linkedLabel: 'Related Invoice',
          });
        });
    }

    if (entityType === 'Deal') {
      const clientLower = (resolvedRecord.clientName || '').toLowerCase();
      const dealTitleLower = (resolvedRecord.title || '').toLowerCase();

      (db.invoices || [])
        .filter((inv: any) =>
          inv.agencyId === agencyId &&
          ((dealTitleLower && inv.dealRef?.toLowerCase().includes(dealTitleLower)) ||
            (clientLower && inv.clientName?.toLowerCase() === clientLower))
        )
        .forEach((inv: any) => {
          linkedEvents.push({
            id: `lnk_inv_${inv.id}`,
            agencyId,
            entityType: 'Deal',
            entityId,
            action: inv.status === 'Paid' ? 'PAYMENT' : 'CREATED',
            title: `Invoice #${inv.number} (${inv.status})`,
            description: `Brokerage bill to ${inv.clientName}: ${formatINR(Number(inv.totalAmount || inv.amount || 0))}`,
            actorName: 'Billing',
            source: 'Invoices',
            createdAt: inv.updatedAt || inv.createdAt,
            isLinked: true,
            linkedLabel: 'Related Invoice',
          });
        });

      (db.documents || [])
        .filter((doc: any) => doc.agencyId === agencyId && ((dealTitleLower && doc.relatedTo?.toLowerCase().includes(dealTitleLower)) || (clientLower && doc.relatedTo?.toLowerCase().includes(clientLower))))
        .forEach((doc: any) => {
          linkedEvents.push({
            id: `lnk_doc_${doc.id}`,
            agencyId,
            entityType: 'Deal',
            entityId,
            action: 'CREATED',
            title: `Document Attached: ${doc.name}`,
            description: `${doc.category || 'Legal'} (${doc.type})`,
            actorName: doc.uploadedBy || 'Agent',
            source: 'Documents Vault',
            createdAt: doc.createdAt,
            isLinked: true,
            linkedLabel: 'Related Document',
          });
        });

      (db.tasks || [])
        .filter((t: any) => t.agencyId === agencyId && dealTitleLower && t.relatedTo?.toLowerCase().includes(dealTitleLower))
        .forEach((t: any) => {
          linkedEvents.push({
            id: `lnk_task_${t.id}`,
            agencyId,
            entityType: 'Deal',
            entityId,
            action: t.status === 'Completed' ? 'STATUS_CHANGE' : 'CREATED',
            title: `Task (${t.status}): ${t.title}`,
            description: `Due ${t.dueDate} • Assigned to ${t.assignedTo || 'Agent'}`,
            actorName: t.assignedTo || 'Agent',
            source: 'Tasks',
            createdAt: t.createdAt,
            isLinked: true,
            linkedLabel: 'Related Task',
          });
        });
    }

    if (entityType === 'Invoice') {
      const invNum = resolvedRecord.number;
      (db.payments || [])
        .filter((p: any) => p.agencyId === agencyId && invNum && p.invoiceNumber === invNum)
        .forEach((p: any) => {
          linkedEvents.push({
            id: `lnk_pay_${p.id}`,
            agencyId,
            entityType: 'Invoice',
            entityId,
            action: 'PAYMENT',
            title: `Payment Receipt ${p.reference}`,
            description: `${formatINR(Number(p.amount || 0))} via ${p.method} • Status: ${p.status}`,
            actorName: p.payerName || resolvedRecord.clientName || 'Client',
            source: 'Payments Ledger',
            createdAt: p.paymentDate || p.createdAt,
            isLinked: true,
            linkedLabel: 'Payment Receipt',
          });
        });
    }
  }

  const sortDesc = (a: UnifiedTimelineEvent, b: UnifiedTimelineEvent) =>
    new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();

  events.sort(sortDesc);
  linkedEvents.sort(sortDesc);

  const stats = {
    total: events.length,
    statusMoves: events.filter((e) => e.action === 'STATUS_CHANGE' || e.action === 'STAGE_CHANGE' || e.action === 'PAYMENT').length,
    edits: events.filter((e) => e.action === 'UPDATED').length,
    shares: events.filter((e) => e.action === 'SHARED').length,
    notes: events.filter((e) => e.action === 'NOTE_ADDED').length,
    linkedCount: linkedEvents.length,
  };

  return NextResponse.json({
    entityType,
    entityId,
    recordSummary: {
      title: getRecordTitle(entityType, resolvedRecord),
      subtitle: getRecordSubtitle(entityType, resolvedRecord),
      exists: Boolean(record),
      archived: Boolean(recycleMatch),
      viewsCount: resolvedRecord?.viewsCount,
      sharesCount: resolvedRecord?.sharesCount,
    },
    events,
    linkedEvents,
    stats,
  });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = await getDb();
  const user = (db.users || []).find((u: any) => u.id === (session.user as any).id);
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  if (!canMutateCRMRecords(user.role)) {
    return NextResponse.json({ error: 'Forbidden: Read-Only users cannot add history logs.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { entityType, entityId, noteType = 'Note', description, title } = body || {};

    if (!isValidEntityType(entityType) || !entityId) {
      return NextResponse.json({ error: 'Valid entityType and entityId are required.' }, { status: 400 });
    }

    const cleanDesc = sanitizeString(description || '', 1500).trim();
    if (!cleanDesc) {
      return NextResponse.json({ error: 'Please write a note or activity summary.' }, { status: 400 });
    }

    const record = getEntityRecord(db, user.agencyId, entityType, entityId);
    if (!record) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    const cleanNoteType = sanitizeString(noteType, 40) || 'Note';
    const recordTitle = getRecordTitle(entityType, record);
    const defaultTitle =
      cleanNoteType === 'Call'
        ? 'Phone Call Logged'
        : cleanNoteType === 'WhatsApp'
          ? 'WhatsApp Follow-up Logged'
          : cleanNoteType === 'Meeting'
            ? 'Client Meeting Logged'
            : cleanNoteType === 'Follow-up'
              ? 'Follow-up Logged'
              : 'Internal Note Added';

    const event = appendHistoryEvent(db, {
      agencyId: user.agencyId,
      entityType,
      entityId,
      entityTitle: recordTitle,
      action: cleanNoteType === 'WhatsApp' ? 'SHARED' : 'NOTE_ADDED',
      title: sanitizeString(title || defaultTitle, 140),
      description: cleanDesc,
      actorName: user.name || 'Agent',
      actorId: user.id,
      source: cleanNoteType,
      metadata: { noteType: cleanNoteType },
    });

    // Also mirror into Communication Timeline for agency-wide visibility
    db.activities = db.activities || [];
    db.activities.unshift({
      id: generateSecureId('act_'),
      agencyId: user.agencyId,
      actor: user.name || 'Agent',
      type:
        cleanNoteType === 'Call'
          ? 'Call'
          : cleanNoteType === 'WhatsApp'
            ? 'WhatsApp'
            : 'Note',
      relatedEntity: entityType,
      relatedId: entityId,
      summary: `${defaultTitle} on ${recordTitle}`,
      details: cleanDesc,
      createdAt: event.createdAt,
    });

    await saveDb(db);

    return NextResponse.json({ success: true, event });
  } catch (err) {
    console.error('Error in history POST:', err);
    return NextResponse.json({ error: 'Failed to add history event.' }, { status: 500 });
  }
}
