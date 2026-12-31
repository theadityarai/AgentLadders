import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/api-auth';

function createSamplePdfBuffer(title: string, category: string, description: string): Buffer {
  const safeTitle = title.replace(/[()\\]/g, '');
  const safeCategory = category.replace(/[()\\]/g, '');
  const safeDesc = description.replace(/[()\\]/g, '').substring(0, 200);

  const streamContent = `BT
/F1 18 Tf
50 720 Td
(${safeTitle}) Tj
ET
BT
/F1 12 Tf
50 680 Td
(Category: ${safeCategory} | AgentLadders) Tj
ET
BT
/F1 10 Tf
50 640 Td
(${safeDesc}) Tj
ET`;

  const streamLength = Buffer.byteLength(streamContent);

  const pdf = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length ${streamLength} >>
stream
${streamContent}
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000010 00000 n 
0000000060 00000 n 
0000000117 00000 n 
0000000244 00000 n 
0000000300 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
368
%%EOF`;

  return Buffer.from(pdf, 'binary');
}

export async function GET(req: Request) {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = (searchParams.get('id') || '').trim();
  const inline = searchParams.get('inline') === '1' || searchParams.get('inline') === 'true';

  if (!id) {
    return NextResponse.json({ error: 'Missing document id' }, { status: 400 });
  }

  const doc = (ctx.db.documents || []).find(
    (d: any) => d.agencyId === ctx.agencyId && d.id === id
  );

  if (!doc) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  const dispositionType = inline ? 'inline' : 'attachment';
  const securityHeaders = {
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; script-src 'none'; frame-ancestors 'self'",
    'X-Frame-Options': 'SAMEORIGIN',
    'Cache-Control': 'private, no-cache, no-store, must-revalidate',
  };

  if (doc.fileData && doc.fileData.startsWith('data:')) {
    try {
      const [header, base64] = doc.fileData.split(',');
      const mimeMatch = header.match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
      const safeMimeDisposition = (inline && !/(svg|html|xml|javascript)/i.test(mime)) ? 'inline' : 'attachment';
      const buffer = Buffer.from(base64, 'base64');

      return new Response(new Uint8Array(buffer), {
        status: 200,
        headers: {
          ...securityHeaders,
          'Content-Type': mime,
          'Content-Disposition': `${safeMimeDisposition}; filename="${encodeURIComponent(doc.name)}"`,
          'Content-Length': buffer.length.toString(),
        },
      });
    } catch {
      // Fallback below
    }
  }

  const isImage = (doc.type + ' ' + doc.name).toLowerCase().match(/(image|png|jpg|jpeg|webp)/);
  if (isImage) {
    const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const buffer = Buffer.from(pngBase64, 'base64');
    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        ...securityHeaders,
        'Content-Type': 'image/png',
        'Content-Disposition': `${dispositionType}; filename="${encodeURIComponent(doc.name)}"`,
      },
    });
  }

  const pdfBuffer = createSamplePdfBuffer(doc.name, doc.category || 'General', doc.description || 'Internal Vault Document');
  return new Response(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      ...securityHeaders,
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${dispositionType}; filename="${encodeURIComponent(doc.name)}"`,
      'Content-Length': pdfBuffer.length.toString(),
    },
  });
}
