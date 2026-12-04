import crypto from 'crypto';
import { formatINR } from './formatters';

export type HistoryEntityType =
  | 'Deal'
  | 'SiteVisit'
  | 'Property'
  | 'Lead'
  | 'Document'
  | 'Invoice'
  | 'Task';

export type HistoryActionType =
  | 'CREATED'
  | 'UPDATED'
  | 'STATUS_CHANGE'
  | 'STAGE_CHANGE'
  | 'SHARED'
  | 'NOTE_ADDED'
  | 'PAYMENT'
  | 'DELETED'
  | 'RESTORED';

export interface HistoryChange {
  field: string;
  label: string;
  from: string;
  to: string;
}

export interface RecordHistoryEvent {
  id: string;
  agencyId: string;
  entityType: HistoryEntityType;
  entityId: string;
  entityTitle?: string;
  action: HistoryActionType;
  title: string;
  description: string;
  actorName: string;
  actorId?: string;
  source?: string;
  changes?: HistoryChange[];
  metadata?: Record<string, string | number | boolean>;
  createdAt: string;
}

interface FieldSpec {
  key: string;
  label: string;
  currency?: boolean;
}

const ENTITY_FIELD_SPECS: Record<HistoryEntityType, FieldSpec[]> = {
  Deal: [
    { key: 'title', label: 'Deal Title' },
    { key: 'stage', label: 'Pipeline Stage' },
    { key: 'amount', label: 'Transaction Value', currency: true },
    { key: 'dealType', label: 'Deal Type' },
    { key: 'clientName', label: 'Client' },
    { key: 'propertyName', label: 'Property' },
    { key: 'probability', label: 'Win Probability %' },
    { key: 'commissionRate', label: 'Commission Rate' },
    { key: 'commissionAmount', label: 'Brokerage Commission', currency: true },
    { key: 'assignedBroker', label: 'Assigned Broker' },
    { key: 'expectedCloseDate', label: 'Expected Close Date' },
    { key: 'notes', label: 'Notes' },
  ],
  SiteVisit: [
    { key: 'status', label: 'Visit Status' },
    { key: 'date', label: 'Visit Date' },
    { key: 'timeSlot', label: 'Time Slot' },
    { key: 'property', label: 'Property' },
    { key: 'client', label: 'Client' },
    { key: 'accompaniedBy', label: 'Accompanied By' },
    { key: 'priority', label: 'Priority' },
    { key: 'interestLevel', label: 'Interest Level' },
    { key: 'feedback', label: 'Client Feedback' },
    { key: 'notes', label: 'Notes' },
  ],
  Property: [
    { key: 'title', label: 'Title' },
    { key: 'status', label: 'Listing Status' },
    { key: 'price', label: 'Quoting Price', currency: true },
    { key: 'purpose', label: 'Purpose' },
    { key: 'type', label: 'Property Type' },
    { key: 'bhk', label: 'Configuration' },
    { key: 'location', label: 'Location' },
    { key: 'carpetAreaSqFt', label: 'Carpet Area (sq.ft)' },
    { key: 'furnishing', label: 'Furnishing' },
    { key: 'possessionStatus', label: 'Possession' },
    { key: 'privacyMode', label: 'Privacy Mode' },
    { key: 'reraId', label: 'RERA ID' },
    { key: 'description', label: 'Description' },
  ],
  Lead: [
    { key: 'name', label: 'Client Name' },
    { key: 'status', label: 'Inquiry Status' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'budget', label: 'Budget' },
    { key: 'budgetMax', label: 'Max Budget', currency: true },
    { key: 'leadPurpose', label: 'Purpose' },
    { key: 'bhkNeeded', label: 'BHK Needed' },
    { key: 'preferredLocalities', label: 'Localities' },
    { key: 'priority', label: 'Priority' },
    { key: 'urgency', label: 'Urgency' },
    { key: 'assignedTo', label: 'Assigned Agent' },
    { key: 'nextFollowUp', label: 'Next Follow-up' },
    { key: 'inquiredProperty', label: 'Primary Property' },
    { key: 'properties', label: 'Shortlisted Properties' },
    { key: 'notes', label: 'Notes' },
  ],
  Document: [
    { key: 'name', label: 'File Name' },
    { key: 'category', label: 'Category' },
    { key: 'type', label: 'Document Type' },
    { key: 'relatedTo', label: 'Linked CRM Records' },
    { key: 'description', label: 'Description' },
  ],
  Invoice: [
    { key: 'number', label: 'Invoice Number' },
    { key: 'status', label: 'Payment Status' },
    { key: 'clientName', label: 'Bill To Client' },
    { key: 'amount', label: 'Taxable Amount', currency: true },
    { key: 'totalAmount', label: 'Total Payable', currency: true },
    { key: 'taxType', label: 'Tax Regime' },
    { key: 'taxRate', label: 'Tax Rate %' },
    { key: 'dueDate', label: 'Due Date' },
    { key: 'dealRef', label: 'Linked Deal' },
    { key: 'notes', label: 'Notes' },
  ],
  Task: [
    { key: 'title', label: 'Task Title' },
    { key: 'status', label: 'Task Status' },
    { key: 'priority', label: 'Priority' },
    { key: 'category', label: 'Category' },
    { key: 'dueDate', label: 'Due Date' },
    { key: 'assignedTo', label: 'Assignee' },
    { key: 'relatedTo', label: 'Linked Record' },
    { key: 'description', label: 'Description' },
  ],
};

function normalizeComparable(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (Array.isArray(val)) return val.map(v => String(v).trim()).filter(Boolean).join(', ');
  if (typeof val === 'number') return isNaN(val) ? '' : String(val);
  return String(val).trim();
}

export function formatHistoryFieldValue(val: unknown, currency = false): string {
  if (val === null || val === undefined || val === '') return '—';
  if (Array.isArray(val)) {
    const clean = val.map(v => String(v).trim()).filter(Boolean);
    return clean.length > 0 ? clean.join(', ') : '—';
  }
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (currency) {
    const num = Number(val);
    if (!isNaN(num) && num > 0) return formatINR(num);
  }
  const str = String(val).trim();
  return str.length > 140 ? `${str.slice(0, 137)}...` : (str || '—');
}

export function diffEntityChanges(
  entityType: HistoryEntityType,
  before: Record<string, any>,
  after: Record<string, any>
): HistoryChange[] {
  const specs = ENTITY_FIELD_SPECS[entityType] || [];
  const changes: HistoryChange[] = [];

  for (const spec of specs) {
    const prevRaw = before?.[spec.key];
    const nextRaw = after?.[spec.key];
    if (normalizeComparable(prevRaw) !== normalizeComparable(nextRaw)) {
      changes.push({
        field: spec.key,
        label: spec.label,
        from: formatHistoryFieldValue(prevRaw, spec.currency),
        to: formatHistoryFieldValue(nextRaw, spec.currency),
      });
    }
  }
  return changes;
}

interface HistoryDbContainer {
  historyEvents?: RecordHistoryEvent[];
  auditLogs?: Array<{
    id: string;
    agencyId: string;
    userId: string;
    userName: string;
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'RESTORE' | 'SHARE' | 'LOGIN';
    entity: string;
    entityId: string;
    details: string;
    createdAt: string;
  }>;
}

const AUDIT_ACTION_MAP: Record<HistoryActionType, 'CREATE' | 'UPDATE' | 'DELETE' | 'RESTORE' | 'SHARE'> = {
  CREATED: 'CREATE',
  UPDATED: 'UPDATE',
  STATUS_CHANGE: 'UPDATE',
  STAGE_CHANGE: 'UPDATE',
  PAYMENT: 'UPDATE',
  NOTE_ADDED: 'UPDATE',
  SHARED: 'SHARE',
  DELETED: 'DELETE',
  RESTORED: 'RESTORE',
};

export function appendHistoryEvent(
  db: HistoryDbContainer,
  params: {
    agencyId: string;
    entityType: HistoryEntityType;
    entityId: string;
    entityTitle?: string;
    action: HistoryActionType;
    title: string;
    description: string;
    actorName?: string;
    actorId?: string;
    source?: string;
    changes?: HistoryChange[];
    metadata?: Record<string, string | number | boolean>;
    syncAuditLog?: boolean;
  }
): RecordHistoryEvent {
  const now = new Date().toISOString();
  const event: RecordHistoryEvent = {
    id: `hist_${crypto.randomBytes(6).toString('hex')}`,
    agencyId: params.agencyId,
    entityType: params.entityType,
    entityId: params.entityId,
    entityTitle: params.entityTitle,
    action: params.action,
    title: params.title,
    description: params.description,
    actorName: params.actorName || 'Agent',
    actorId: params.actorId,
    source: params.source || 'CRM',
    changes: params.changes && params.changes.length > 0 ? params.changes : undefined,
    metadata: params.metadata,
    createdAt: now,
  };

  db.historyEvents = db.historyEvents || [];
  db.historyEvents.unshift(event);

  if (params.syncAuditLog !== false) {
    db.auditLogs = db.auditLogs || [];
    db.auditLogs.unshift({
      id: `aud_${crypto.randomBytes(6).toString('hex')}`,
      agencyId: params.agencyId,
      userId: params.actorId || 'system',
      userName: params.actorName || 'Agent',
      action: AUDIT_ACTION_MAP[params.action] || 'UPDATE',
      entity: params.entityType,
      entityId: params.entityId,
      details: `${params.title}${params.entityTitle ? ` (${params.entityTitle})` : ''}: ${params.description}`,
      createdAt: now,
    });
  }

  return event;
}

export function trackEntityCreate(
  db: HistoryDbContainer,
  actor: { id?: string; name?: string; agencyId: string },
  entityType: HistoryEntityType,
  entityId: string,
  entityTitle: string,
  description: string,
  source = 'CRM',
  metadata?: Record<string, string | number | boolean>
): RecordHistoryEvent {
  const createLabels: Record<HistoryEntityType, string> = {
    Deal: 'Deal created in pipeline',
    SiteVisit: 'Site visit scheduled',
    Property: 'Property added to inventory',
    Lead: 'Inquiry captured',
    Document: 'Document uploaded to vault',
    Invoice: 'Invoice generated',
    Task: 'Task created',
  };

  return appendHistoryEvent(db, {
    agencyId: actor.agencyId,
    entityType,
    entityId,
    entityTitle,
    action: 'CREATED',
    title: createLabels[entityType],
    description,
    actorName: actor.name || 'Agent',
    actorId: actor.id,
    source,
    metadata,
  });
}

export function trackEntityUpdate(
  db: HistoryDbContainer,
  actor: { id?: string; name?: string; agencyId: string },
  entityType: HistoryEntityType,
  entityId: string,
  entityTitle: string,
  before: Record<string, any>,
  after: Record<string, any>,
  source = 'CRM'
): RecordHistoryEvent | null {
  const changes = diffEntityChanges(entityType, before, after);
  if (changes.length === 0) return null;

  const stageChange = changes.find(c => c.field === 'stage');
  const statusChange = changes.find(c => c.field === 'status');

  let action: HistoryActionType = 'UPDATED';
  let title = `Updated ${changes.map(c => c.label).slice(0, 3).join(', ')}${changes.length > 3 ? ` +${changes.length - 3} more` : ''}`;
  let description = changes.map(c => `${c.label}: ${c.from} → ${c.to}`).join(' • ');

  if (stageChange) {
    action = 'STAGE_CHANGE';
    title = `Pipeline stage moved to "${stageChange.to}"`;
    description = `Moved from "${stageChange.from}" to "${stageChange.to}"${changes.length > 1 ? ` (+${changes.length - 1} other updates)` : ''}`;
  } else if (statusChange) {
    if (entityType === 'Invoice' && statusChange.to === 'Paid') {
      action = 'PAYMENT';
      title = 'Payment recorded — marked Paid';
      description = `Status changed from "${statusChange.from}" to "Paid"`;
    } else {
      action = 'STATUS_CHANGE';
      title = `Status changed to "${statusChange.to}"`;
      description = `Moved from "${statusChange.from}" to "${statusChange.to}"${changes.length > 1 ? ` (+${changes.length - 1} other updates)` : ''}`;
    }
  }

  return appendHistoryEvent(db, {
    agencyId: actor.agencyId,
    entityType,
    entityId,
    entityTitle,
    action,
    title,
    description,
    actorName: actor.name || 'Agent',
    actorId: actor.id,
    source,
    changes,
  });
}
