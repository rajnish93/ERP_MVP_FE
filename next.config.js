/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Support multi-tenant subdomains in development
  // Note: allowedDevOrigins expects hostname strings, not wildcards in all versions
  experimental: {
    // This might be needed for some versions, but standard allowedDevOrigins is usually top-level
  },
  allowedDevOrigins: [
    "localhost",
    "lvh.me",
    "*.lvh.me"
  ],
  // API proxy configuration for development
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1/:path*',
      },
      {
        source: '/static/:path*',
        destination: 'http://localhost:80/static/:path*',
      },
    ];
  },
};

module.exports = nextConfig;

