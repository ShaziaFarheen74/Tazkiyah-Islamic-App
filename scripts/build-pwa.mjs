// Run after `expo export -p web` (see "export:web" in package.json):  node scripts/build-pwa.mjs [dist]
// Writes dist/sw.js from scripts/sw.template.js, listing every exported file so the installed
// web app can open offline. The version is a hash of the files, so any change ships as an update.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(process.cwd(), process.argv[2] ?? 'dist');
if (!existsSync(join(dist, 'index.html'))) {
  console.error(`build-pwa: ${dist}/index.html not found — run "expo export -p web" first.`);
  process.exit(1);
}

// Not part of the app shell: the worker itself, source maps, and Expo's export metadata.
const skip = file => file === 'sw.js' || file === 'metadata.json' || file.endsWith('.map') || file.split('/').some(part => part.startsWith('.'));

function walk(dir) {
  return readdirSync(dir).flatMap(name => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(dist).map(full => relative(dist, full).split(sep).join('/')).filter(f => !skip(f)).sort();
const hash = createHash('sha256');
let bytes = 0;
for (const f of files) { const buf = readFileSync(join(dist, f)); bytes += buf.length; hash.update(f).update('\0').update(buf); }
const version = hash.digest('hex').slice(0, 16);
// encodeURI keeps "/" but escapes spaces, brackets and the like. The worker normalises each
// request the same way before looking it up (see `canon` in sw.template.js).
const urls = files.map(f => '/' + encodeURI(f));

const template = readFileSync(join(here, 'sw.template.js'), 'utf8');
const out = template.replace("'__PWA_VERSION__'", JSON.stringify(version)).replace('__PWA_FILES__', JSON.stringify(urls, null, 2));
if (out.includes('__PWA_')) { console.error('build-pwa: the service worker template placeholders were not filled in.'); process.exit(1); }
writeFileSync(join(dist, 'sw.js'), out);
console.log(`build-pwa: wrote sw.js — ${files.length} files, ${(bytes / 1024 / 1024).toFixed(1)} MB, version ${version}`);
