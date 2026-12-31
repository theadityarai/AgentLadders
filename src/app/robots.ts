import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXTAUTH_URL || 'https://agent-ladders.vercel.app';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/login', '/signup', '/forgot-password', '/p/'],
        disallow: [
          '/dashboard/',
          '/admin/',
          '/super-admin/',
          '/api/',
          '/d/',
          '/_next/',
          '/static/'
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: ['/', '/login', '/signup', '/forgot-password', '/p/'],
        disallow: ['/dashboard/', '/admin/', '/super-admin/', '/api/', '/d/'],
      }
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
