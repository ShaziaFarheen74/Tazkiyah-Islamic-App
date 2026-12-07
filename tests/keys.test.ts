// The Edge Functions must work with Supabase's new key format and with the legacy one.
import assert from 'node:assert/strict';
import { pickKey } from '../supabase/functions/_shared/keys.ts';

assert.equal(pickKey('{"default":"sb_secret_a"}', 'legacy'), 'sb_secret_a');            // new keys win
assert.equal(pickKey('{"billing":"sb_secret_b"}', 'legacy'), 'sb_secret_b');            // any named key if there is no default
assert.equal(pickKey(undefined, 'legacy'), 'legacy');                                    // legacy only
assert.equal(pickKey('not json', 'legacy'), 'legacy');                                   // malformed JSON falls back
assert.equal(pickKey('{}', 'legacy'), 'legacy');                                         // empty dictionary falls back
assert.throws(() => pickKey(undefined, undefined), /key missing/);                       // nothing configured is a clear error
console.log('function keys: all checks passed');
