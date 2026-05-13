/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const b = process.env.BACKEND_URL || 'http://localhost:8000';
    const goBackend = process.env.GO_BACKEND_URL || 'http://localhost:8080';
    return [
      // API rewrites — FastAPI
      { source: '/backend/:path*', destination: b + '/api/:path*' },
      // WebSocket rewrite — allows WS to go through Next.js proxy in production
      { source: '/ws/:path*', destination: b + '/api/ws/:path*' },
      // Go Backend (PQC-IPSEC) rewrites
      { source: '/ipsec-api/:path*', destination: goBackend + '/:path*' },
    ];
  },
};
module.exports = nextConfig;
