import { NextResponse } from 'next/server';
import { saveDb } from '@/lib/db';
import { sendSupportEmail } from '@/lib/mail';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';
import crypto from 'crypto';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const tickets = (ctx.db.supportTickets || []).filter(t => t.agencyId === ctx.agencyId);
  return NextResponse.json({ tickets });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const now = new Date().toISOString();
  const agency = ctx.db.agencies.find(a => a.id === ctx.agencyId);

  const cleanSubject = cleanStr(data.subject, 200) || 'Support Inquiry';
  const cleanMessage = cleanStr(data.message || data.subject, 2000);
  const cleanContract = cleanStr(data.contractType, 100);
  const cleanCategory = cleanStr(data.category, 60) || 'General';
  const cleanPriority = ['Low', 'Medium', 'High', 'Urgent'].includes(cleanStr(data.priority, 20))
    ? cleanStr(data.priority, 20)
    : 'Medium';

  const newTicket = {
    id: generateSecureId('tic_'),
    agencyId: ctx.agencyId,
    agencyName: agency?.name || 'AgentLadders Agency',
    ticketNumber: 'TICK-' + crypto.randomInt(1000, 10000),
    subject: cleanSubject,
    category: cleanCategory,
    priority: cleanPriority,
    status: 'Open',
    contractType: cleanContract,
    createdByName: ctx.user.name || 'Agency Admin',
    createdByEmail: ctx.user.email,
    messages: [
      {
        id: generateSecureId('msg_'),
        sender: ctx.user.name || 'Agency Admin',
        isStaff: false,
        text: cleanMessage,
        timestamp: now,
      },
    ],
    createdAt: now,
  };

  ctx.db.supportTickets = ctx.db.supportTickets || [];
  ctx.db.supportTickets.unshift(newTicket as any);

  ctx.db.notifications = ctx.db.notifications || [];
  ctx.db.notifications.unshift({
    id: generateSecureId('notif_'),
    agencyId: ctx.agencyId,
    userId: ctx.user.id,
    title: 'Support Ticket Submitted',
    message: `Ticket ${newTicket.ticketNumber} "${newTicket.subject}" created.`,
    type: 'system',
    read: false,
    createdAt: now,
  });

  if (ctx.user.email) {
    await sendSupportEmail({
      to: ctx.user.email,
      subject: `[${newTicket.ticketNumber}] Ticket Received: ${newTicket.subject}`,
      template: 'ticket_created',
      ticket: newTicket as any,
      messageText: cleanMessage,
      recipientRole: 'broker',
    });
  }

  await sendSupportEmail({
    to: 'support@agentladders.com',
    subject: `[NEW TICKET] ${newTicket.ticketNumber} from ${newTicket.agencyName}: ${newTicket.subject}`,
    template: 'ticket_created',
    ticket: newTicket as any,
    messageText: cleanMessage,
    recipientRole: 'admin',
  });

  await saveDb(ctx.db);
  return NextResponse.json({ success: true, ticket: newTicket, emailDispatched: true });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const ticketId = typeof data.ticketId === 'string' ? data.ticketId : '';
  const cleanMessage = cleanStr(data.message, 2000);

  if (!ticketId || !cleanMessage) {
    return NextResponse.json({ error: 'Missing ticketId or message' }, { status: 400 });
  }

  const ticketIndex = (ctx.db.supportTickets || []).findIndex(t => t.id === ticketId && t.agencyId === ctx.agencyId);
  if (ticketIndex === -1) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  const now = new Date().toISOString();
  const ticket = ctx.db.supportTickets[ticketIndex];
  if (!Array.isArray(ticket.messages)) {
    ticket.messages = [];
  }

  ticket.messages.push({
    id: generateSecureId('msg_'),
    sender: ctx.user.name || 'Agency User',
    isStaff: false,
    text: cleanMessage,
    timestamp: now,
  });

  if (ticket.status === 'Resolved') {
    ticket.status = 'In Review';
  }

  await sendSupportEmail({
    to: 'support@agentladders.com',
    subject: `[BROKER REPLY] ${ticket.ticketNumber} from ${ticket.agencyName || ctx.user.name}: ${ticket.subject}`,
    template: 'ticket_reply_user',
    ticket: ticket as any,
    messageText: cleanMessage,
    recipientRole: 'admin',
  });

  await saveDb(ctx.db);
  return NextResponse.json({ success: true, ticket });
}

