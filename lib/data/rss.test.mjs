/**
 * Run with: node lib/data/rss.test.mjs
 */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { getMiniHeadline, parseRssTitles } from './rss.js';

const xml = readFileSync(new URL('../fixtures/bbc-rss.xml', import.meta.url), 'utf8');

assert.deepStrictEqual(parseRssTitles(xml), [
  "Funeral director breached families' trust",
  'Second & headline',
]);

const ok = async () => ({ ok: true, text: async () => xml });
assert.strictEqual(await getMiniHeadline({}, ok), "Funeral director breached families' trust");

const boom = async () => {
  throw new Error('down');
};
assert.strictEqual(await getMiniHeadline({}, boom), '');
assert.strictEqual(await getMiniHeadline({}, async () => ({ ok: false, status: 503 })), '');

console.log('rss: ok');

const keepAlive = setInterval(() => {}, 100);
const hang = (_url, { signal } = {}) =>
  new Promise((_, reject) => signal?.addEventListener('abort', () => reject(signal.reason)));
const t0 = Date.now();
assert.strictEqual(await getMiniHeadline({ MINI_FETCH_TIMEOUT_MS: '50' }, hang), '');
assert.ok(Date.now() - t0 < 2000, 'rss fetch times out');
console.log('rss timeout: ok');
clearInterval(keepAlive);
