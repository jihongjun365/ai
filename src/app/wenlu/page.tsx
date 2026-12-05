import WenluClient from '../../../wenlu/web/WenluClient';

// Keep HTML current across preview deployments.
export const dynamic = 'force-dynamic';
export default function Page() { return <WenluClient />; }
