/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    const backend = process.env.WENLU_PYTHON_BACKEND_URL || 'http://127.0.0.1:8000';
    return { beforeFiles: [{ source: '/admin', destination: `${backend}/api/wenlu/intro/admin` }, { source: '/api/wenlu/intro/:path*', destination: `${backend}/api/wenlu/intro/:path*` }, { source: '/api/wenlu/recommendation/:path*', destination: `${backend}/api/wenlu/recommendation/:path*` }, { source: '/api/wenlu/chat/:path*', destination: `${backend}/api/wenlu/chat/:path*` }, { source: '/api/wenlu/ai', destination: `${backend}/api/wenlu/ai` }, { source: '/api/wenlu/answers/check', destination: `${backend}/api/wenlu/answers/check` }, ...['login', 'register', 'logout', 'profile', 'onboarding', 'questions', 'publish', 'pause', 'answers'].map(path => ({ source: `/api/wenlu/${path}`, destination: `${backend}/api/wenlu/${path}` }))] };
  },
  async headers() {
    return [{ source: '/wenlu', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] }];
  },
  async redirects() {
    return [{ source: '/wenlu/web', destination: '/wenlu', permanent: false }];
  },
};

export default nextConfig;
