// Run with:  npx tsx tests/usage.test.ts
// Usage counts carry screen paths, never ids or anything a person typed.
import assert from 'node:assert/strict';
import { deviceFrom } from '../api/track';
import { cleanPath } from '../src/lib/usagePath';

assert.equal(cleanPath('/'), '/');
assert.equal(cleanPath('/reflect?section=heart'), '/reflect');
assert.equal(cleanPath('/entry/3f2c9a1e-77b0-4c1d-9b55-0d1e2f3a4b5c'), '/entry/:id');
assert.equal(cleanPath('/entry/mf3k2l9xa0q1z8w7'), '/entry/:id');
assert.equal(cleanPath('/season/ramadan'), '/season/ramadan');
assert.equal(cleanPath('/grow/quality/12'), '/grow/quality/:id');
assert.ok(cleanPath('/' + 'a/'.repeat(100)).length <= 80);

assert.equal(deviceFrom('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'), 'iPhone');
assert.equal(deviceFrom('Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile Safari'), 'Android phone');
assert.equal(deviceFrom('Mozilla/5.0 (Linux; Android 15; Tab S9) Safari'), 'Android tablet');
assert.equal(deviceFrom('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'Windows');
assert.equal(deviceFrom('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5)'), 'Mac');
assert.equal(deviceFrom('okhttp/4.12.0'), 'Other');
console.log('usage paths and devices ✓');
