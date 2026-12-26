/**
 * Run with: node lib/mini.test.mjs
 */
import assert from 'node:assert';
import { getConfig } from './config.js';
import { generateBmp } from './generate.js';
import { formatMiniDate, formatMiniTime } from './components/Mini.js';

const when = new Date('2026-12-25T17:05:00Z');
assert.strictEqual(formatMiniTime(when, 'America/Santiago'), '14:05');
assert.strictEqual(formatMiniDate(when, 'America/Santiago'), 'vie 25 dic');
// Midnight edge: still the 24th in Santiago, already the 25th in UTC.
assert.strictEqual(formatMiniDate(new Date('2026-12-25T01:30:00Z'), 'America/Santiago'), 'jue 24 dic');

const config = getConfig('mini');
assert.deepStrictEqual(config.dimensions, { width: 250, height: 122 });
assert.strictEqual(config.bitDepth, 1);
assert.strictEqual(config.orientation, 'landscape');
assert.strictEqual(config.battery, false);
assert.ok(getConfig('one'), 'existing configs untouched');

const stubFetch = headline => async url => {
  if (String(url).includes('open-meteo')) {
    return {
      ok: true,
      json: async () => ({ current: { temperature_2m: 21.6, weather_code: 2, is_day: 1 } }),
    };
  }
  return {
    ok: true,
    text: async () => `<rss><channel><item><title>${headline}</title></item></channel></rss>`,
  };
};

const check = async label => {
  const bmp = await generateBmp(config, '0', { MINI_TZ: 'America/Santiago' });
  const view = new DataView(bmp.buffer, bmp.byteOffset, bmp.byteLength);
  assert.strictEqual(bmp.length, 62 + 32 * 122, `${label}: size`);
  assert.strictEqual(view.getUint32(18, true), 250, `${label}: width`);
  assert.strictEqual(view.getInt32(22, true), -122, `${label}: height`);
  assert.strictEqual(view.getUint16(28, true), 1, `${label}: depth`);
  assert.ok(bmp.subarray(62).some(b => b !== 0xff), `${label}: not blank`);
};

const realFetch = globalThis.fetch;
try {
  globalThis.fetch = stubFetch('Short headline');
  await check('normal');

  globalThis.fetch = stubFetch('Very long headline '.repeat(20));
  await check('long headline');

  globalThis.fetch = async () => {
    throw new Error('network down');
  };
  await check('fetch failing');
} finally {
  globalThis.fetch = realFetch;
}

console.log('mini: ok');
