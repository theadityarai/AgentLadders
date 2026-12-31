import { NextResponse } from 'next/server';
import { saveDb } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const db = ctx.db;
  db.notifications = db.notifications || [];

  let userNotifs = db.notifications.filter(
    n => n.userId === ctx.user.id || (n.agencyId === ctx.agencyId && (!n.userId || n.userId === ctx.user.id || n.userId === 'all'))
  );

  if (userNotifs.length === 0) {
    const welcomeNotifs = [
      {
        id: generateSecureId('notif_'),
        agencyId: ctx.agencyId,
        userId: ctx.user.id,
        title: 'Welcome to AgentLadders',
        message: 'Your real estate brokerage workspace is ready. Start by adding buyer inquiries or properties.',
        type: 'info',
        read: false,
        createdAt: new Date().toISOString(),
      },
    ];
    db.notifications.unshift(...welcomeNotifs);
    await saveDb(db);
    userNotifs = welcomeNotifs;
  }

  userNotifs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return NextResponse.json({ notifications: userNotifs });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  ctx.db.notifications = ctx.db.notifications || [];
  const newNotif = {
    id: generateSecureId('notif_'),
    agencyId: ctx.agencyId,
    userId: ctx.user.id,
    title: cleanStr(data.title, 200) || 'Test Notification',
    message: cleanStr(data.message, 1000) || 'This is a notification alert from AgentLadders.',
    type: cleanStr(data.type, 50) || 'info',
    read: false,
    createdAt: new Date().toISOString(),
  };

  ctx.db.notifications.unshift(newNotif);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, notification: newNotif });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const { id, markAllRead } = data;
  const userId = ctx.user.id;

  if (markAllRead) {
    (ctx.db.notifications || []).forEach(n => {
      if (n.userId === userId || (n.agencyId === ctx.agencyId && (!n.userId || n.userId === 'all'))) {
        n.read = true;
      }
    });
    await saveDb(ctx.db);
    return NextResponse.json({ success: true });
  }

  const notif = (ctx.db.notifications || []).find(
    n => n.id === id && (n.userId === userId || n.agencyId === ctx.agencyId)
  );
  if (notif) {
    notif.read = true;
    await saveDb(ctx.db);
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (id && ctx.db.notifications) {
    ctx.db.notifications = ctx.db.notifications.filter(
      n => !(n.id === id && (n.userId === ctx.user.id || n.agencyId === ctx.agencyId))
    );
    await saveDb(ctx.db);
  }

  return NextResponse.json({ success: true });
}
