import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(req);
  const limitCheck = checkRateLimit(`public_doc_${ip}`, { limit: 60, windowMs: 60 * 1000 });
  if (!limitCheck.allowed) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  const { id } = await params;
  const db = await getDb();

  // Strictly require an explicitly shared publicToken & isPublic === true to prevent unauthenticated vault enumeration
  const doc = (db.documents || []).find(
    (d: any) => d.isPublic === true && typeof d.publicToken === 'string' && d.publicToken === id
  );

  if (!doc) {
    return NextResponse.json({ error: 'Document not found or sharing is disabled.' }, { status: 404 });
  }

  const agency = (db.agencies || []).find(a => a.id === doc.agencyId);

  return NextResponse.json({
    id: (doc as any).publicToken,
    name: doc.name,
    type: doc.type,
    category: doc.category || 'General',
    size: doc.size,
    description: doc.description || '',
    fileData: doc.fileData || '',
    uploadedBy: doc.uploadedBy || 'Advisor',
    createdAt: doc.createdAt,
    agencyName: agency?.name || 'AgentLadders Real Estate',
    agencyPhone: agency?.phone || agency?.whatsapp || '',
    agencyLogo: agency?.logo || agency?.logoUrl || '',
  });
}
