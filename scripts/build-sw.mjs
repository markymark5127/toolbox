// Writes dist/sw.js with a precache list of the app shell. Runs after `astro build`.
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;

// The site is static and served from dist/. If astro's output went somewhere else (for example
// a Cloudflare adapter got added by `wrangler deploy` auto-setup), stop with a clear message.
if (!existsSync(join(dist, 'index.html'))) {
  console.error(
    'build-sw: dist/index.html not found. The site must build as static output to dist/ ' +
      '(no SSR adapter). Check astro.config.mjs and that wrangler.jsonc is committed.',
  );
  process.exit(1);
}
const walk = (dir) =>
  !existsSync(dir)
    ? []
    : readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

// Shell = home, offline page, manifest, icons and CSS. JS for each tool is cached on first use.
const shell = [
  '/',
  '/offline/',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  ...walk(join(dist, '_astro'))
    .filter((p) => p.endsWith('.css'))
    .map((p) => '/' + p.slice(dist.length).replace(/\\/g, '/')),
];

const hash = createHash('sha256');
// Hash relative paths (sorted) so the version depends only on the output, not the build machine.
for (const f of walk(dist).sort()) {
  if (f.endsWith('sw.js')) continue;
  hash.update(f.slice(dist.length)).update(readFileSync(f));
}
const version = hash.digest('hex').slice(0, 12);

const tpl = readFileSync(new URL('./sw.template.js', import.meta.url), 'utf8');
writeFileSync(join(dist, 'sw.js'), tpl.replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(shell, null, 2)));
console.log(`sw.js written (version ${version}, ${shell.length} precached files)`);
