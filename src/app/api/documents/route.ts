import { NextResponse } from 'next/server';
import { saveDb, archiveDeletedRecord } from '@/lib/db';
import { sanitizeString, isValidUploadedMime, generateSecureId } from '@/lib/sanitize';
import { trackEntityCreate, trackEntityUpdate } from '@/lib/history';
import { cleanStr, requireAuth, safeJson, sanitizeMediaUrl } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const agencyDocs = (ctx.db.documents || [])
    .filter(d => d.agencyId === ctx.agencyId)
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

  return NextResponse.json({ documents: agencyDocs });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const rawFileData = typeof data.fileData === 'string' ? data.fileData.trim() : '';
  if (rawFileData.length > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'Payload too large (max 5MB)' }, { status: 413 });
  }

  let validatedFileData = '';
  if (rawFileData) {
    if (rawFileData.startsWith('data:')) {
      if (!isValidUploadedMime(rawFileData)) {
        return NextResponse.json(
          { error: 'Unsupported or unsafe file format. Allowed formats: PDF, Images, Word, Excel, CSV, Text.' },
          { status: 400 }
        );
      }
      validatedFileData = rawFileData;
    } else {
      const safeExternal = sanitizeMediaUrl(rawFileData, false);
      if (!safeExternal) {
        return NextResponse.json({ error: 'Invalid or unsafe file reference.' }, { status: 400 });
      }
      validatedFileData = safeExternal;
    }
  }

  const newDoc = {
    id: generateSecureId('doc_'),
    publicToken: generateSecureId('docpub_', 12),
    isPublic: Boolean(data.isPublic === true),
    agencyId: ctx.agencyId,
    name: cleanStr(data.name, 150) || 'Document.pdf',
    type: cleanStr(data.type, 50) || 'PDF',
    category: cleanStr(data.category, 50) || 'General',
    size: cleanStr(data.size, 30) || '1.2 MB',
    fileData: validatedFileData,
    uploadedBy: sanitizeString(ctx.user.name || 'Agent', 100),
    relatedTo: data.relatedTo ? cleanStr(data.relatedTo, 500) : undefined,
    description: data.description ? cleanStr(data.description, 1000) : undefined,
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.documents) ctx.db.documents = [];
  ctx.db.documents.unshift(newDoc);
  trackEntityCreate(
    ctx.db,
    ctx.user,
    'Document',
    newDoc.id,
    newDoc.name,
    `Uploaded ${newDoc.type} (${newDoc.size}) under "${newDoc.category}"${newDoc.relatedTo ? ` linked to ${newDoc.relatedTo}` : ''}`
  );
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, document: newDoc });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  let id = searchParams.get('id');
  if (!id) {
    const parsed = await safeJson(req);
    if (!parsed.errorResponse && typeof parsed.data.id === 'string') {
      id = parsed.data.id;
    }
  }
  if (!id) return NextResponse.json({ error: 'Missing document id' }, { status: 400 });

  if (ctx.db.documents) {
    const deleted = ctx.db.documents.find(d => d.id === id && d.agencyId === ctx.agencyId);
    if (deleted) {
      ctx.db.documents = ctx.db.documents.filter(d => !(d.id === id && d.agencyId === ctx.agencyId));
      archiveDeletedRecord(ctx.db, {
        agencyId: ctx.agencyId,
        userId: ctx.user.id,
        userName: ctx.user.name,
        entityType: 'Document',
        originalId: deleted.id,
        name: deleted.name,
        record: deleted,
      });
      await saveDb(ctx.db);
    }
  }

  return NextResponse.json({ success: true });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing document id' }, { status: 400 });
  }

  if (!ctx.db.documents) ctx.db.documents = [];
  const index = ctx.db.documents.findIndex(d => d.id === data.id && d.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

  const existingDoc = ctx.db.documents[index] as any;
  const beforeDoc = { ...existingDoc };

  const nextPublicToken = existingDoc.publicToken || generateSecureId('docpub_', 12);

  const updatedDoc = {
    ...existingDoc,
    name: data.name ? cleanStr(data.name, 150) : existingDoc.name,
    category: data.category ? cleanStr(data.category, 50) : existingDoc.category,
    description: data.description !== undefined ? cleanStr(data.description, 1000) : existingDoc.description,
    relatedTo: data.relatedTo !== undefined ? cleanStr(data.relatedTo, 500) : existingDoc.relatedTo,
    isPublic: data.isPublic !== undefined ? Boolean(data.isPublic) : existingDoc.isPublic,
    publicToken: nextPublicToken,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.documents[index] = updatedDoc;
  trackEntityUpdate(ctx.db, ctx.user, 'Document', updatedDoc.id, updatedDoc.name, beforeDoc, updatedDoc);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, document: updatedDoc });
}
