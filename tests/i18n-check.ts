/**
 * Lists every t('…') text in the app that has no Urdu or Roman Urdu translation yet.
 *   npx tsx tests/i18n-check.ts                 whole app
 *   npx tsx tests/i18n-check.ts src/features/grow   one folder or file
 * Exits with 1 when something is missing, so it can guard a build.
 * Only literal keys can be checked; texts that come from content (t(item.label)) are checked by
 * tests/i18n.test.ts instead.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROMAN } from '../src/i18n/roman';
import { UR } from '../src/i18n/ur';

const roots = process.argv.slice(2).length ? process.argv.slice(2) : ['src'];
const files: string[] = [];
const walk = (p: string) => {
  if (statSync(p).isDirectory()) { for (const f of readdirSync(p)) if (f !== 'i18n') walk(join(p, f)); }
  else if (/\.(ts|tsx)$/.test(p)) files.push(p);
};
roots.forEach(walk);

/** t('…') or t("…") with a literal first argument; handles escaped quotes. */
const CALL = /\bt\(\s*(['"])((?:\\.|(?!\1).)*)\1/g;
const unescape = (s: string, q: string) => s.replace(new RegExp(`\\\\${q}`, 'g'), q).replace(/\\n/g, '\n').replace(/\\\\/g, '\\');

let missing = 0;
const keys = new Set<string>();
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  const out: string[] = [];
  for (const m of src.matchAll(CALL)) {
    const key = unescape(m[2], m[1]);
    keys.add(key);
    const gaps = [!(key in UR) && 'ur', !(key in ROMAN) && 'roman'].filter(Boolean);
    if (gaps.length) out.push(`  [${gaps.join(', ')}] ${JSON.stringify(key)}`);
  }
  if (out.length) { missing += out.length; console.log(`${f}\n${[...new Set(out)].join('\n')}`); }
}
console.log(`\n${keys.size} texts checked in ${files.length} files · ${missing ? `${missing} need a translation` : 'all translated'}`);
process.exit(missing ? 1 : 0);
