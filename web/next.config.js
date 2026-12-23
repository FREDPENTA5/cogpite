/** @type {import('next').NextConfig} */
const nextConfig = {
  // Old addresses that Google already knows (several were in the earlier
  // sitemap and reported as 404) now point permanently to the real pages.
  async redirects() {
    return [
      { source: '/blog/government-tenders-uganda-guide', destination: '/blog/ict-tenders-in-uganda', permanent: true },
      { source: '/blog/ppda-procurement-process-explained', destination: '/blog/how-to-bid-for-government-tenders-in-uganda', permanent: true },
      { source: '/blog/tender-management-best-practices', destination: '/blog/qualify-a-government-tender-in-30-minutes', permanent: true },
      { source: '/blog/rfp-tracking-tools-comparison', destination: '/blog/how-to-find-ict-tenders-in-uganda', permanent: true },
      { source: '/blog/ai-procurement-intelligence-africa', destination: '/features', permanent: true },
      { source: '/tenders', destination: '/uganda-tenders', permanent: true },
      { source: '/tenders/uganda', destination: '/uganda-tenders', permanent: true },
      { source: '/tenders/kenya', destination: '/kenya-tenders', permanent: true },
      { source: '/tenders/rwanda', destination: '/rwanda-tenders', permanent: true },
      { source: '/tenders/tanzania', destination: '/tanzania-tenders', permanent: true },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            key: 'Strict-Transport-Security',
            value: "max-age=63072000",
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: "same-origin-allow-popups",
          },
          {
            key: 'Content-Security-Policy',
            value: "base-uri 'self'; object-src 'none'; frame-ancestors 'self'",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
