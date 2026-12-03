/**
 * Edge- and Node-safe cookie helpers shared between NextAuth config and middleware
 * so HTTP local servers (http://localhost:3000) and HTTPS deployments use identical cookie names.
 */
export function shouldUseSecureCookies(): boolean {
  if (process.env.NEXTAUTH_URL) {
    return process.env.NEXTAUTH_URL.startsWith('https://');
  }
  return Boolean(process.env.VERCEL);
}

export function getSessionCookieName(): string {
  return shouldUseSecureCookies()
    ? '__Secure-next-auth.session-token'
    : 'next-auth.session-token';
}
