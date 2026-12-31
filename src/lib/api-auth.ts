import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB, User, getDb } from '@/lib/db';
import { canManageBilling, canManageFinancials, canMutateCRMRecords, normalizeRole, UserRole } from '@/lib/rbac';
import { sanitizeString } from '@/lib/sanitize';

export interface AuthContext {
  db: DB;
  user: User;
  role: UserRole;
  agencyId: string;
  isSuperAdmin: boolean;
}

export interface RequireAuthOptions {
  superAdmin?: boolean;
  mutate?: boolean;
  financial?: boolean;
  billing?: boolean;
  roles?: UserRole[];
}

/**
 * Verifies the active session against live db.users and agency status,
 * closing revoked-session / deleted-user / suspended-agency / RBAC gaps.
 */
export async function requireAuth(
  options: RequireAuthOptions = {}
): Promise<{ ctx: AuthContext; errorResponse?: undefined } | { ctx?: undefined; errorResponse: NextResponse }> {
  const session = await getServerSession(authOptions);
  const sessionUser = session?.user as { id?: string; email?: string; role?: string; agencyId?: string } | undefined;

  if (!sessionUser || (!sessionUser.id && !sessionUser.email)) {
    return {
      errorResponse: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
    };
  }

  const db = await getDb();
  const normalizedEmail = (sessionUser.email || '').trim().toLowerCase();
  const liveUser = db.users.find(
    u => (sessionUser.id && u.id === sessionUser.id) || (normalizedEmail && u.email.toLowerCase() === normalizedEmail)
  );

  if (!liveUser) {
    return {
      errorResponse: NextResponse.json({ error: 'Account no longer active' }, { status: 401 }),
    };
  }

  const role = normalizeRole(liveUser.role);
  const isSuperAdmin = role === 'SUPER_ADMIN';

  if (options.superAdmin && !isSuperAdmin) {
    return {
      errorResponse: NextResponse.json({ error: 'Forbidden: Super Admin access required' }, { status: 403 }),
    };
  }

  if (!isSuperAdmin && liveUser.agencyId) {
    const agency = (db.agencies || []).find(a => a.id === liveUser.agencyId);
    if (agency && (agency.status === 'Inactive' || agency.status === 'Suspended')) {
      return {
        errorResponse: NextResponse.json({ error: 'Agency workspace is suspended or inactive' }, { status: 403 }),
      };
    }
  }

  if (options.mutate && !canMutateCRMRecords(role, isSuperAdmin)) {
    return {
      errorResponse: NextResponse.json({ error: 'Forbidden: Read-only accounts cannot modify records' }, { status: 403 }),
    };
  }

  if (options.financial && !canManageFinancials(role, isSuperAdmin)) {
    return {
      errorResponse: NextResponse.json({ error: 'Forbidden: Financial permissions required' }, { status: 403 }),
    };
  }

  if (options.billing && !canManageBilling(role, isSuperAdmin)) {
    return {
      errorResponse: NextResponse.json({ error: 'Forbidden: Owner permissions required' }, { status: 403 }),
    };
  }

  if (options.roles && options.roles.length > 0 && !isSuperAdmin && !options.roles.includes(role)) {
    return {
      errorResponse: NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 }),
    };
  }

  return {
    ctx: {
      db,
      user: liveUser,
      role,
      agencyId: liveUser.agencyId || sessionUser.agencyId || 'ag_default',
      isSuperAdmin,
    },
  };
}

/**
 * Safely parses a JSON request body without throwing uncaught SyntaxError 500s.
 */
export async function safeJson<T = Record<string, any>>(
  req: Request
): Promise<{ data: T; errorResponse?: undefined } | { data?: undefined; errorResponse: NextResponse }> {
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        errorResponse: NextResponse.json({ error: 'Request body must be a JSON object' }, { status: 400 }),
      };
    }
    return { data: parsed as T };
  } catch {
    return {
      errorResponse: NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 }),
    };
  }
}

/**
 * Safe string coercion + XSS sanitization that never throws on non-string values.
 */
export function cleanStr(val: unknown, maxLen: number = 500): string {
  if (typeof val === 'string') return sanitizeString(val, maxLen);
  if (typeof val === 'number' && !Number.isNaN(val)) return String(val);
  return '';
}

/**
 * Validates and cleans external/uploaded media URLs, rejecting script/HTML protocols.
 */
export function sanitizeMediaUrl(val: unknown, allowImageDataUri: boolean = true): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, 2_000_000);
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:')) return '';
  if (lower.startsWith('data:')) {
    if (!allowImageDataUri) return '';
    return /^data:image\/(jpeg|jpg|png|webp|avif);base64,/i.test(trimmed) ? trimmed : '';
  }
  if (lower.startsWith('https://') || lower.startsWith('http://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  return '';
}

/**
 * Sanitizes string arrays or delimited strings cleanly into string[].
 */
export function sanitizeStringArray(val: unknown, maxItems: number = 50, maxLen: number = 120): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map(item => cleanStr(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

/**
 * Returns trusted public application origin from NEXTAUTH_URL instead of trusting Host headers.
 */
export function getTrustedOrigin(): string {
  const configured = process.env.NEXTAUTH_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercelUrl) {
    return vercelUrl.startsWith('http') ? vercelUrl.replace(/\/+$/, '') : `https://${vercelUrl}`.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}
