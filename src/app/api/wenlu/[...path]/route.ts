// Next.js requires route entry points in src/app; implementation lives in wenlu/backend.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export { GET, POST } from '../../../../../wenlu/backend/routes';
