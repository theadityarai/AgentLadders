import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';
import { getAuthSecret, getSessionCookieName, shouldUseSecureCookies } from '@/lib/auth-cookie';

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;

    // Super Admin privilege check for /admin and /super-admin routes
    if (pathname.startsWith('/admin') || pathname.startsWith('/super-admin')) {
      const isSuperAdmin = String(token?.role || '').toUpperCase() === 'SUPER_ADMIN';

      if (!isSuperAdmin) {
        const url = req.nextUrl.clone();
        url.pathname = '/dashboard';
        return NextResponse.redirect(url);
      }
    }

    const response = NextResponse.next();
    
    // Defense-in-depth security headers
    response.headers.set('X-Frame-Options', 'SAMEORIGIN');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set('X-XSS-Protection', '1; mode=block');
    if (shouldUseSecureCookies()) {
      response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }
    response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
    response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');

    return response;
  },
  {
    secret: getAuthSecret(),
    cookies: {
      sessionToken: {
        name: getSessionCookieName(),
      },
    },
    callbacks: {
      authorized: ({ token, req }) => {
        const pathname = req.nextUrl.pathname;
        if (pathname.startsWith('/dashboard') || pathname.startsWith('/admin') || pathname.startsWith('/super-admin')) {
          return !!token;
        }
        return true;
      },
    },
    pages: {
      signIn: '/login',
    },
  }
);

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*', '/super-admin/:path*'],
};
