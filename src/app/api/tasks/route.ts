import { NextResponse } from 'next/server';
import { getDb, saveDb, generateDummyDataForAgency } from '@/lib/db';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

import { canMutateCRMRecords } from '@/lib/rbac';
import { sanitizeString, generateSecureId } from '@/lib/sanitize';
import { appendHistoryEvent, trackEntityCreate, trackEntityUpdate } from '@/lib/history';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDb();
  const user = db.users.find(u => u.id === (session.user as any).id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  if ((db.tasks || []).filter(t => t.agencyId === user.agencyId).length === 0) {
    generateDummyDataForAgency(user.agencyId, db);
  }

  const agencyTasks = (db.tasks || []).filter(t => t.agencyId === user.agencyId);
  return NextResponse.json({ tasks: agencyTasks });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDb();
  const user = db.users.find(u => u.id === (session.user as any).id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  if (!canMutateCRMRecords(user.role)) {
    return NextResponse.json({ error: 'Forbidden: Read-Only users do not have permission to create tasks.' }, { status: 403 });
  }

  const data = await req.json();

  if (!data.title || !data.title.trim()) {
    return NextResponse.json({ error: 'Task title is required.' }, { status: 400 });
  }
  if (!data.dueDate || !data.dueDate.trim()) {
    return NextResponse.json({ error: 'Task due date is required.' }, { status: 400 });
  }
  if (!data.status || !data.status.trim()) {
    return NextResponse.json({ error: 'Task status is required.' }, { status: 400 });
  }

  const newTask = {
    ...data,
    id: generateSecureId('task_'),
    agencyId: user.agencyId,
    title: sanitizeString(data.title.trim(), 200),
    assignedTo: sanitizeString(data.assignedTo || user.name || 'Agent', 100),
    dueDate: sanitizeString(data.dueDate || new Date().toISOString().split('T')[0], 50),
    category: sanitizeString(data.category || 'Follow-up Call', 50),
    priority: sanitizeString(data.priority || 'Medium', 50),
    relatedTo: sanitizeString(data.relatedTo || '', 200),
    description: sanitizeString(data.description || '', 1000),
    status: sanitizeString(data.status || 'Pending', 50),
    createdAt: new Date().toISOString()
  };

  if (!db.tasks) db.tasks = [];
  db.tasks.push(newTask);
  trackEntityCreate(
    db,
    user,
    'Task',
    newTask.id,
    newTask.title,
    `Assigned to ${newTask.assignedTo} • Priority: ${newTask.priority} • Due ${newTask.dueDate}`
  );
  await saveDb(db);

  return NextResponse.json({ success: true, task: newTask });
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDb();
  const user = db.users.find(u => u.id === (session.user as any).id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  if (!canMutateCRMRecords(user.role)) {
    return NextResponse.json({ error: 'Forbidden: Read-Only users do not have permission to modify tasks.' }, { status: 403 });
  }

  const data = await req.json();
  const task = (db.tasks || []).find(t => t.id === data.id && t.agencyId === user.agencyId);
  if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 });

  const beforeTask = { ...task };
  if (data.status) task.status = sanitizeString(data.status, 50);
  if (data.title) task.title = sanitizeString(data.title, 200);
  if (data.assignedTo) task.assignedTo = sanitizeString(data.assignedTo, 100);
  if (data.dueDate) task.dueDate = sanitizeString(data.dueDate, 50);
  if (data.category) task.category = sanitizeString(data.category, 50);
  if (data.priority) task.priority = sanitizeString(data.priority, 50);
  if (data.relatedTo !== undefined) task.relatedTo = sanitizeString(data.relatedTo, 200);
  if (data.description !== undefined) task.description = sanitizeString(data.description, 1000);

  trackEntityUpdate(db, user, 'Task', task.id, task.title, beforeTask, task);
  await saveDb(db);
  return NextResponse.json({ success: true, task });
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDb();
  const user = db.users.find(u => u.id === (session.user as any).id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  if (!canMutateCRMRecords(user.role)) {
    return NextResponse.json({ error: 'Forbidden: Read-Only users do not have permission to delete tasks.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing task id' }, { status: 400 });

  if (db.tasks) {
    const deleted = db.tasks.find(t => t.id === id && t.agencyId === user.agencyId);
    if (deleted) {
      db.tasks = db.tasks.filter(t => !(t.id === id && t.agencyId === user.agencyId));
      appendHistoryEvent(db, {
        agencyId: user.agencyId,
        entityType: 'Task',
        entityId: deleted.id,
        entityTitle: deleted.title,
        action: 'DELETED',
        title: 'Task deleted',
        description: `Task "${deleted.title}" removed by ${user.name || 'Agent'}.`,
        actorName: user.name || 'Agent',
        actorId: user.id,
      });
      await saveDb(db);
    }
  }

  return NextResponse.json({ success: true });
}
