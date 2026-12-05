/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    const backend = process.env.WENLU_PYTHON_BACKEND_URL || 'http://127.0.0.1:8000';
    return { beforeFiles: [{ source: '/admin', destination: `${backend}/api/wenlu/intro/admin` }, { source: '/api/wenlu/:path*', destination: `${backend}/api/wenlu/:path*` }] };
  },
  async headers() {
    return [{ source: '/wenlu', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] }];
  },
  async redirects() {
    return [{ source: '/wenlu/web', destination: '/wenlu', permanent: false }];
  },
};

export default nextConfig;
