// Fix for NextAuth URL & Secret resolution on Vercel
if (typeof window === 'undefined' && typeof process !== 'undefined') {
  try {
    const pEnv = process.env;
    if (pEnv) {
      if (!pEnv['NEXTAUTH_URL'] || pEnv['NEXTAUTH_URL'].trim() === '') {
        const vercelUrl = pEnv['VERCEL_PROJECT_PRODUCTION_URL'] || pEnv['VERCEL_URL'];
        if (vercelUrl) {
          Object.assign(pEnv, {
            NEXTAUTH_URL: vercelUrl.startsWith('http') ? vercelUrl : `https://${vercelUrl}`
          });
        }
      }
    }
  } catch {
    // Ignore any environment mutation errors
  }
}
