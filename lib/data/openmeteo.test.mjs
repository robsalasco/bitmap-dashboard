/**
 * Run with: node lib/data/openmeteo.test.mjs
 */
import assert from 'node:assert';
import { getMiniWeather, wmoToIcon } from './openmeteo.js';
import { iconMap } from '../components/weather-icons.js';

assert.strictEqual(wmoToIcon(0, true), 'c01d');
assert.strictEqual(wmoToIcon(0, false), 'c01n');
assert.ok(wmoToIcon(61, true) in iconMap);
assert.ok(wmoToIcon(9999, true) in iconMap);
for (const code of [0, 1, 2, 3, 45, 48, 51, 55, 61, 65, 71, 75, 80, 82, 95, 99]) {
  assert.ok(wmoToIcon(code, true) in iconMap, `day ${code}`);
  assert.ok(wmoToIcon(code, false) in iconMap, `night ${code}`);
}

const ok = async () => ({
  ok: true,
  json: async () => ({ current: { temperature_2m: 21.6, weather_code: 0, is_day: 1 } }),
});
const w = await getMiniWeather({}, ok);
assert.strictEqual(w.temp, 22);
assert.strictEqual(w.city, 'Santiago');
assert.strictEqual(w.icon, 'c01d');

const w2 = await getMiniWeather({ MINI_CITY: 'Valparaiso' }, ok);
assert.strictEqual(w2.city, 'Valparaiso');

const boom = async () => {
  throw new Error('network down');
};
const f = await getMiniWeather({}, boom);
assert.strictEqual(f.temp, '--');
assert.strictEqual(f.description, 'sin datos');

const bad = async () => ({ ok: false, status: 500 });
assert.strictEqual((await getMiniWeather({}, bad)).temp, '--');

console.log('openmeteo: ok');

const keepAlive = setInterval(() => {}, 100);
const hang = (_url, { signal } = {}) =>
  new Promise((_, reject) => signal?.addEventListener('abort', () => reject(signal.reason)));
const t0 = Date.now();
const slow = await getMiniWeather({ MINI_FETCH_TIMEOUT_MS: '50' }, hang);
assert.strictEqual(slow.temp, '--');
assert.ok(Date.now() - t0 < 2000, 'weather fetch times out');
console.log('openmeteo timeout: ok');
clearInterval(keepAlive);
