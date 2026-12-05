import type { CapacitorConfig } from '@capacitor/cli';

// Wenlu currently depends on a running Next.js server and Python API. The
// native shell loads that deployment; it is not an offline static export.
const rawUrl = process.env.WENLU_APP_URL;
let server: CapacitorConfig['server'];
if (rawUrl) {
  const url = new URL(rawUrl);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/wenlu') {
    throw new Error('WENLU_APP_URL must be an HTTPS URL ending in /wenlu, without credentials, query or fragment');
  }
  server = { url: url.toString(), cleartext: false };
}

const config: CapacitorConfig = {
  appId: 'com.mingboai.wenlu', // Placeholder: confirm ownership before store submission.
  appName: '问路',
  webDir: 'wenlu/mobile/www',
  server,
};
export default config;
