import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { appendHistoryEvent, trackEntityCreate, trackEntityUpdate } from '@/lib/history';
import { cleanStr, requireAuth, safeJson, sanitizeStringArray } from '@/lib/api-auth';
import {
  countSiteVisitSchedules,
  getLocalDateStr,
  matchesSiteVisitSchedule,
  parseScheduleQueryParam
} from '@/lib/site-visit-schedule';

export async function GET(req: Request) {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.siteVisits || []).filter(s => s.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyVisits = (ctx.db.siteVisits || []).filter(s => s.agencyId === ctx.agencyId);
  const todayStr = getLocalDateStr();
  const scheduleCounts = countSiteVisitSchedules(agencyVisits, todayStr);
  const { searchParams } = new URL(req.url);
  const scheduleFilter = parseScheduleQueryParam(searchParams.get('schedule'));

  const filteredVisits = scheduleFilter
    ? agencyVisits.filter(v => matchesSiteVisitSchedule(v.date, scheduleFilter, todayStr))
    : agencyVisits;

  return NextResponse.json({
    siteVisits: filteredVisits,
    visits: filteredVisits,
    scheduleCounts
  });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const cleanClient = cleanStr(data.client, 100) || 'Client';
  let clientPhone = cleanStr(data.clientPhone, 30);
  if (!clientPhone && cleanClient && ctx.db.leads) {
    const matchedLead = ctx.db.leads.find(
      l => l.name?.trim().toLowerCase() === cleanClient.toLowerCase() && l.agencyId === ctx.agencyId
    );
    if (matchedLead?.phone) clientPhone = matchedLead.phone;
  }

  const cleanProps = sanitizeStringArray(data.properties, 20, 200);
  const propName = cleanStr(data.property, 150) || (cleanProps[0] || 'Property Tour');

  const newVisit = {
    id: generateSecureId('vis_'),
    agencyId: ctx.agencyId,
    property: propName,
    properties: cleanProps.length > 0 ? cleanProps : propName ? [propName] : [],
    propertyId: cleanStr(data.propertyId, 100) || undefined,
    client: cleanClient,
    clientPhone,
    date: cleanStr(data.date, 50) || getLocalDateStr(),
    timeSlot: cleanStr(data.timeSlot, 50) || '11:30 AM - 12:30 PM',
    locality: cleanStr(data.locality, 150) || undefined,
    accompaniedBy: cleanStr(data.accompaniedBy, 100) || ctx.user.name || 'Agency Advisor',
    status: cleanStr(data.status, 50) || 'Scheduled',
    feedback: cleanStr(data.feedback, 1000),
    notes: cleanStr(data.notes, 1000),
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.siteVisits) ctx.db.siteVisits = [];
  ctx.db.siteVisits.unshift(newVisit as any);
  trackEntityCreate(
    ctx.db,
    ctx.user,
    'SiteVisit',
    newVisit.id,
    `${newVisit.client} — ${newVisit.property}`,
    `Scheduled on ${newVisit.date} (${newVisit.timeSlot}) with ${newVisit.accompaniedBy}`
  );
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, visit: newVisit });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing visit id' }, { status: 400 });
  }

  if (!ctx.db.siteVisits) ctx.db.siteVisits = [];
  const index = ctx.db.siteVisits.findIndex(v => v.id === data.id && v.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Visit not found' }, { status: 404 });

  const existing = ctx.db.siteVisits[index] as any;
  const beforeVisit = { ...existing };

  const cleanProps = data.properties !== undefined ? sanitizeStringArray(data.properties, 20, 200) : existing.properties;
  const updatedVisit = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    property: data.property !== undefined ? cleanStr(data.property, 150) : existing.property,
    properties: cleanProps,
    client: data.client !== undefined ? cleanStr(data.client, 100) : existing.client,
    clientPhone: data.clientPhone !== undefined ? cleanStr(data.clientPhone, 30) : existing.clientPhone,
    date: data.date !== undefined ? cleanStr(data.date, 50) : existing.date,
    timeSlot: data.timeSlot !== undefined ? cleanStr(data.timeSlot, 50) : existing.timeSlot,
    locality: data.locality !== undefined ? cleanStr(data.locality, 150) : existing.locality,
    accompaniedBy: data.accompaniedBy !== undefined ? cleanStr(data.accompaniedBy, 100) : existing.accompaniedBy,
    feedback: data.feedback !== undefined ? cleanStr(data.feedback, 1000) : existing.feedback,
    notes: data.notes !== undefined ? cleanStr(data.notes, 1000) : existing.notes,
    status: data.status !== undefined ? cleanStr(data.status, 50) : existing.status,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.siteVisits[index] = updatedVisit;
  trackEntityUpdate(
    ctx.db,
    ctx.user,
    'SiteVisit',
    updatedVisit.id,
    `${updatedVisit.client} — ${updatedVisit.property}`,
    beforeVisit,
    updatedVisit
  );
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, visit: updatedVisit });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing visit id' }, { status: 400 });

  if (ctx.db.siteVisits) {
    const deleted = ctx.db.siteVisits.find(s => s.id === id && s.agencyId === ctx.agencyId);
    if (deleted) {
      ctx.db.siteVisits = ctx.db.siteVisits.filter(s => !(s.id === id && s.agencyId === ctx.agencyId));
      appendHistoryEvent(ctx.db, {
        agencyId: ctx.agencyId,
        entityType: 'SiteVisit',
        entityId: deleted.id,
        entityTitle: `${deleted.client} — ${deleted.property}`,
        action: 'DELETED',
        title: 'Site visit deleted',
        description: `Visit on ${deleted.date} (${deleted.timeSlot || 'Time TBA'}) removed by ${ctx.user.name || 'Agent'}.`,
        actorName: ctx.user.name || 'Agent',
        actorId: ctx.user.id,
      });
      await saveDb(ctx.db);
    }
  }

  return NextResponse.json({ success: true });
}
