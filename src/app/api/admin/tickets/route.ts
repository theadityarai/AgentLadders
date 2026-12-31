import { NextResponse } from 'next/server';
import { saveDb } from '@/lib/db';
import { sendSupportEmail } from '@/lib/mail';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth({ superAdmin: true });
  if (errorResponse) return errorResponse;

  const agenciesMap = new Map((ctx.db.agencies || []).map(a => [a.id, a.name]));
  const tickets = (ctx.db.supportTickets || []).map(t => ({
    ...t,
    agencyName: t.agencyName || agenciesMap.get(t.agencyId) || 'Unknown Agency',
  }));

  return NextResponse.json({ tickets });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ superAdmin: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const ticketId = typeof data.ticketId === 'string' ? data.ticketId : '';
  const status = typeof data.status === 'string' ? data.status : undefined;
  const replyMessage = cleanStr(data.replyMessage, 4000);

  if (!ticketId) {
    return NextResponse.json({ error: 'Missing ticketId' }, { status: 400 });
  }

  const ticketIndex = (ctx.db.supportTickets || []).findIndex(t => t.id === ticketId);
  if (ticketIndex === -1) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  const ticket = ctx.db.supportTickets[ticketIndex];
  const oldStatus = ticket.status;
  const now = new Date().toISOString();

  if (status && ['Open', 'In Review', 'Resolved'].includes(status)) {
    ticket.status = status as 'Open' | 'In Review' | 'Resolved';
  }

  const agency = (ctx.db.agencies || []).find(a => a.id === ticket.agencyId);
  const notifPref = agency?.notificationPrefs?.['Support ticket updates'] ?? { inApp: true, email: true };
  const agencyUsers = (ctx.db.users || []).filter(u => u.agencyId === ticket.agencyId);
  const creatorUser = agencyUsers.find(
    u => ticket.createdByEmail && u.email?.toLowerCase() === ticket.createdByEmail?.toLowerCase()
  );
  const targetUserIds = creatorUser
    ? [creatorUser.id]
    : agencyUsers.length > 0
    ? agencyUsers.map(u => u.id)
    : [''];

  if (replyMessage) {
    if (!Array.isArray(ticket.messages)) {
      ticket.messages = [];
    }
    ticket.messages.push({
      id: generateSecureId('msg_'),
      sender: ctx.user.name || 'AgentLadders Support HQ',
      isStaff: true,
      text: replyMessage,
      timestamp: now,
    });

    if (!status) {
      ticket.status = 'In Review';
    }

    if (notifPref.inApp !== false) {
      ctx.db.notifications = ctx.db.notifications || [];
      targetUserIds.forEach(tUserId => {
        ctx.db.notifications.unshift({
          id: generateSecureId('notif_'),
          agencyId: ticket.agencyId,
          userId: tUserId,
          title: `Support Reply: ${ticket.ticketNumber}`,
          message: `AgentLadders HQ replied: "${replyMessage.substring(0, 85)}${replyMessage.length > 85 ? '...' : ''}" on ticket "${ticket.subject}".`,
          type: 'info',
          read: false,
          createdAt: now,
        });
      });
    }
  } else if (status && status !== oldStatus) {
    if (notifPref.inApp !== false) {
      ctx.db.notifications = ctx.db.notifications || [];
      targetUserIds.forEach(tUserId => {
        ctx.db.notifications.unshift({
          id: generateSecureId('notif_'),
          agencyId: ticket.agencyId,
          userId: tUserId,
          title: `Ticket ${ticket.ticketNumber} ${status}`,
          message: `Your ticket "${ticket.subject}" status was updated to ${status} by AgentLadders HQ.`,
          type: status === 'Resolved' ? 'success' : 'info',
          read: false,
          createdAt: now,
        });
      });
    }
  }

  if (notifPref.email !== false && ticket.createdByEmail) {
    await sendSupportEmail({
      to: ticket.createdByEmail,
      subject: `[HQ Update] Ticket ${ticket.ticketNumber} status is now ${ticket.status}: ${ticket.subject}`,
      template: ticket.status === 'Resolved' ? 'ticket_resolved' : 'ticket_reply_staff',
      ticket: ticket as any,
      messageText: replyMessage || `Ticket status has been updated to ${ticket.status} by AgentLadders HQ.`,
      recipientRole: 'broker',
    });
  }

  await saveDb(ctx.db);
  return NextResponse.json({
    success: true,
    ticket,
    emailDispatched: notifPref.email !== false && Boolean(ticket.createdByEmail),
  });
}
