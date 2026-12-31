import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency } from '@/lib/db';
import { generateSecureId } from '@/lib/sanitize';
import { appendHistoryEvent, trackEntityCreate, trackEntityUpdate } from '@/lib/history';
import { cleanStr, requireAuth, safeJson } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.tasks || []).filter(t => t.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyTasks = (ctx.db.tasks || []).filter(t => t.agencyId === ctx.agencyId);
  return NextResponse.json({ tasks: agencyTasks });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const cleanTitle = cleanStr(data.title, 200);
  if (!cleanTitle) {
    return NextResponse.json({ error: 'Task title is required.' }, { status: 400 });
  }

  const cleanDueDate = cleanStr(data.dueDate, 50) || new Date().toISOString().split('T')[0];
  const cleanStatus = cleanStr(data.status, 50) || 'Pending';

  const newTask = {
    id: generateSecureId('task_'),
    agencyId: ctx.agencyId,
    title: cleanTitle,
    assignedTo: cleanStr(data.assignedTo, 100) || ctx.user.name || 'Advisor',
    dueDate: cleanDueDate,
    category: cleanStr(data.category, 80) || 'Follow-up Call',
    priority: cleanStr(data.priority, 50) || 'Medium',
    relatedTo: cleanStr(data.relatedTo, 200),
    phone: cleanStr(data.phone, 30),
    description: cleanStr(data.description, 1000),
    status: cleanStatus,
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.tasks) ctx.db.tasks = [];
  ctx.db.tasks.push(newTask as any);
  trackEntityCreate(
    ctx.db,
    ctx.user,
    'Task',
    newTask.id,
    newTask.title,
    `Assigned to ${newTask.assignedTo} • Priority: ${newTask.priority} • Due ${newTask.dueDate}`
  );
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, task: newTask });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing task id' }, { status: 400 });
  }

  const task = (ctx.db.tasks || []).find(t => t.id === data.id && t.agencyId === ctx.agencyId);
  if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 });

  const beforeTask = { ...task };
  if (data.status !== undefined) task.status = cleanStr(data.status, 50) || task.status;
  if (data.title !== undefined) task.title = cleanStr(data.title, 200) || task.title;
  if (data.assignedTo !== undefined) task.assignedTo = cleanStr(data.assignedTo, 100);
  if (data.dueDate !== undefined) task.dueDate = cleanStr(data.dueDate, 50);
  if (data.category !== undefined) task.category = cleanStr(data.category, 80);
  if (data.priority !== undefined) task.priority = cleanStr(data.priority, 50);
  if (data.relatedTo !== undefined) task.relatedTo = cleanStr(data.relatedTo, 200);
  if (data.phone !== undefined) (task as any).phone = cleanStr(data.phone, 30);
  if (data.description !== undefined) task.description = cleanStr(data.description, 1000);

  trackEntityUpdate(ctx.db, ctx.user, 'Task', task.id, task.title, beforeTask, task);
  await saveDb(ctx.db);
  return NextResponse.json({ success: true, task });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing task id' }, { status: 400 });

  if (ctx.db.tasks) {
    const deleted = ctx.db.tasks.find(t => t.id === id && t.agencyId === ctx.agencyId);
    if (deleted) {
      ctx.db.tasks = ctx.db.tasks.filter(t => !(t.id === id && t.agencyId === ctx.agencyId));
      appendHistoryEvent(ctx.db, {
        agencyId: ctx.agencyId,
        entityType: 'Task',
        entityId: deleted.id,
        entityTitle: deleted.title,
        action: 'DELETED',
        title: 'Task deleted',
        description: `Task "${deleted.title}" removed by ${ctx.user.name || 'Agent'}.`,
        actorName: ctx.user.name || 'Agent',
        actorId: ctx.user.id,
      });
      await saveDb(ctx.db);
    }
  }

  return NextResponse.json({ success: true });
}
