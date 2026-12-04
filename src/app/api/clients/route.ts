import { NextResponse } from 'next/server';
import { getDb, saveDb, generateDummyDataForAgency, archiveDeletedRecord } from '@/lib/db';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { sanitizeString, generateSecureId } from '@/lib/sanitize';
import { canMutateCRMRecords } from '@/lib/rbac';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDb();
  const user = db.users.find(u => u.id === (session.user as any).id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  if ((db.clients || []).filter(c => c.agencyId === user.agencyId).length === 0) {
    generateDummyDataForAgency(user.agencyId, db);
  }

  const agencyClients = (db.clients || []).filter(c => c.agencyId === user.agencyId);
  return NextResponse.json({ clients: agencyClients });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDb();
  const user = db.users.find(u => u.id === (session.user as any).id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  if (!canMutateCRMRecords(user.role)) {
    return NextResponse.json({ error: 'Forbidden: Read-Only users do not have permission to create clients.' }, { status: 403 });
  }

  const data = await req.json();

  if (!data.name || !data.name.trim()) {
    return NextResponse.json({ error: 'Client name is required.' }, { status: 400 });
  }
  const cleanPhone = (data.phone || '').replace(/\D/g, '').slice(-10);
  if (!cleanPhone || cleanPhone.length !== 10) {
    return NextResponse.json({ error: 'A valid 10-digit mobile number is required.' }, { status: 400 });
  }

  const newClient = {
    ...data,
    id: generateSecureId('cli_'),
    agencyId: user.agencyId,
    name: sanitizeString(data.name.trim(), 100),
    email: sanitizeString(data.email || '', 100),
    phone: sanitizeString(data.phone || '', 30),
    type: sanitizeString(data.type || 'Buyer', 50),
    requirement: sanitizeString(data.requirement || '', 200),
    budget: sanitizeString(data.budget || '', 50),
    preferredLocation: sanitizeString(data.preferredLocation || '', 150),
    preferredChannel: sanitizeString(data.preferredChannel || 'WhatsApp', 50),
    source: sanitizeString(data.source || data.preferredChannel || 'Direct Inbound', 80),
    assignedManager: sanitizeString(data.assignedManager || 'Aditya Rai', 100),
    inquiredProperty: data.inquiredProperty ? sanitizeString(String(data.inquiredProperty), 200) : '',
    properties: Array.isArray(data.properties)
      ? data.properties.map((p: unknown) => sanitizeString(String(p), 200)).filter(Boolean)
      : [],
    notes: sanitizeString(data.notes || '', 1000),
    createdAt: new Date().toISOString()
  };

  if (!db.clients) db.clients = [];
  db.clients.push(newClient);
  await saveDb(db);

  return NextResponse.json({ success: true, client: newClient });
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDb();
  const user = db.users.find(u => u.id === (session.user as any).id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  if (!canMutateCRMRecords(user.role)) {
    return NextResponse.json({ error: 'Forbidden: Read-Only users do not have permission to modify clients.' }, { status: 403 });
  }

  const data = await req.json();
  if (!data.id) return NextResponse.json({ error: 'Missing client id' }, { status: 400 });

  if (!db.clients) db.clients = [];
  const index = db.clients.findIndex(c => c.id === data.id && c.agencyId === user.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Client not found' }, { status: 404 });

  const updatedClient = {
    ...db.clients[index],
    ...data,
    id: db.clients[index].id, // IMMUTABLE
    agencyId: db.clients[index].agencyId, // IMMUTABLE: cross-tenant isolation
    name: data.name !== undefined ? sanitizeString(data.name, 100) : db.clients[index].name,
    email: data.email !== undefined ? sanitizeString(data.email, 100) : db.clients[index].email,
    phone: data.phone !== undefined ? sanitizeString(data.phone, 30) : db.clients[index].phone,
    inquiredProperty: data.inquiredProperty !== undefined ? sanitizeString(String(data.inquiredProperty), 200) : db.clients[index].inquiredProperty,
    properties: Array.isArray(data.properties)
      ? data.properties.map((p: unknown) => sanitizeString(String(p), 200)).filter(Boolean)
      : db.clients[index].properties,
    notes: data.notes !== undefined ? sanitizeString(data.notes, 1000) : db.clients[index].notes,
    updatedAt: new Date().toISOString()
  };

  db.clients[index] = updatedClient;
  await saveDb(db);

  return NextResponse.json({ success: true, client: updatedClient });
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDb();
  const user = db.users.find(u => u.id === (session.user as any).id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  if (!canMutateCRMRecords(user.role)) {
    return NextResponse.json({ error: 'Forbidden: Read-Only users do not have permission to delete clients.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing client id' }, { status: 400 });

  if (db.clients) {
    const deleted = db.clients.find(c => c.id === id && c.agencyId === user.agencyId);
    if (deleted) {
      db.clients = db.clients.filter(c => !(c.id === id && c.agencyId === user.agencyId));
      archiveDeletedRecord(db, {
        agencyId: user.agencyId,
        userId: user.id,
        userName: user.name,
        entityType: 'Client',
        originalId: deleted.id,
        name: deleted.name,
        record: deleted
      });
      await saveDb(db);
    }
  }

  return NextResponse.json({ success: true });
}
