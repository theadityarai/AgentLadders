import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const startTime = Date.now();
  let dbStatus: 'healthy' | 'degraded' = 'healthy';

  try {
    await getDb();
  } catch (err) {
    dbStatus = 'degraded';
    console.error('[Health Check] DB Read error:', err);
  }

  const latencyMs = Date.now() - startTime;
  const httpStatus = dbStatus === 'healthy' ? 200 : 503;

  return NextResponse.json(
    {
      status: dbStatus,
      timestamp: new Date().toISOString(),
      latencyMs,
    },
    {
      status: httpStatus,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
        'X-Health-Status': dbStatus,
      },
    }
  );
}
