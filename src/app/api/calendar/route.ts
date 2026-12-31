import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.calendarEvents || []).filter(c => c.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyEvents = (ctx.db.calendarEvents || []).filter(c => c.agencyId === ctx.agencyId);
  return NextResponse.json({ events: agencyEvents });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const newEvent = {
    id: generateSecureId('evt_'),
    agencyId: ctx.agencyId,
    title: cleanStr(data.title, 150) || 'New Event',
    date: cleanStr(data.date, 50) || new Date().toISOString().split('T')[0],
    time: cleanStr(data.time, 50) || '10:00 AM',
    type: cleanStr(data.type, 50) || 'Meeting',
    location: cleanStr(data.location, 200) || 'Office / Online',
    attendees: cleanStr(data.attendees, 200),
    notes: cleanStr(data.notes, 500),
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.calendarEvents) ctx.db.calendarEvents = [];
  ctx.db.calendarEvents.push(newEvent as any);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, event: newEvent });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing event id' }, { status: 400 });
  }

  if (!ctx.db.calendarEvents) ctx.db.calendarEvents = [];
  const index = ctx.db.calendarEvents.findIndex(c => c.id === data.id && c.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

  const existing = ctx.db.calendarEvents[index] as any;
  const updatedEvent = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    title: data.title !== undefined ? cleanStr(data.title, 150) : existing.title,
    date: data.date !== undefined ? cleanStr(data.date, 50) : existing.date,
    time: data.time !== undefined ? cleanStr(data.time, 50) : existing.time,
    type: data.type !== undefined ? cleanStr(data.type, 50) : existing.type,
    location: data.location !== undefined ? cleanStr(data.location, 200) : existing.location,
    attendees: data.attendees !== undefined ? cleanStr(data.attendees, 200) : existing.attendees,
    notes: data.notes !== undefined ? cleanStr(data.notes, 500) : existing.notes,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.calendarEvents[index] = updatedEvent;
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, event: updatedEvent });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing event id' }, { status: 400 });

  if (ctx.db.calendarEvents) {
    ctx.db.calendarEvents = ctx.db.calendarEvents.filter(c => !(c.id === id && c.agencyId === ctx.agencyId));
    await saveDb(ctx.db);
  }

  return NextResponse.json({ success: true });
}

