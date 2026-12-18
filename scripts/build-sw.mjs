// Writes dist/sw.js with a precache list of the app shell. Runs after `astro build`.
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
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
for (const f of walk(dist)) if (!f.endsWith('sw.js')) hash.update(f).update(readFileSync(f));
const version = hash.digest('hex').slice(0, 12);

const tpl = readFileSync(new URL('./sw.template.js', import.meta.url), 'utf8');
writeFileSync(join(dist, 'sw.js'), tpl.replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(shell, null, 2)));
console.log(`sw.js written (version ${version}, ${shell.length} precached files)`);
