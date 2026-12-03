import { writeFile } from 'node:fs/promises';

const origin = process.env.CODESPRINT_API_ORIGIN?.trim();
const redirects = [];
if (origin || process.env.CI === 'true') {
  const apiUrl = URL.parse(origin ?? '');
  if (!apiUrl || apiUrl.protocol !== 'https:' || apiUrl.username || apiUrl.password ||
      apiUrl.pathname !== '/' || apiUrl.search || apiUrl.hash) {
    throw new Error('Set CODESPRINT_API_ORIGIN to the public HTTPS origin of the Express API, without /api.');
  }
  redirects.push(`/api/* ${apiUrl.origin}/api/:splat 200`);
} else {
  console.log('Local build created without an API rewrite. Run npm run dev for the local API proxy.');
}

redirects.push('/* /index.html 200');
await writeFile(new URL('./dist/_redirects', import.meta.url), `${redirects.join('\n')}\n`);
