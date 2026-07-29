/**
 * Verifies the skia-canvas replacement: RgbQuant driven directly off raw RGBA
 * still quantises to the configured palette with Floyd-Steinberg dithering.
 *
 * Requires the legacy `jimp` dependency (to decode/encode test images only).
 * Run with: node worker/dither.test.mjs
 * Writes dithered output next to the source image for eyeballing.
 */
import assert from 'node:assert';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dither } from './dither.js';

const require = createRequire(import.meta.url);
const Jimp = require('jimp');

const OUTPUT_DIR = 'lib/.test-output';

const PALETTES = {
  'artbw (2 colour)': {
    dithKern: 'FloydSteinberg',
    minHueCols: 4096,
    colors: 2,
    boxSize: [200, 200],
    palette: [
      [0, 0, 0],
      [255, 255, 255],
    ],
  },
  'art (7 colour)': {
    dithKern: 'FloydSteinberg',
    minHueCols: 4096,
    colors: 7,
    boxSize: [200, 200],
    palette: [
      [0, 0, 0],
      [255, 255, 255],
      [0, 128, 0],
      [0, 0, 255],
      [255, 0, 0],
      [255, 255, 0],
      [255, 170, 0],
    ],
  },
};

const source = await Jimp.read('lib/fixtures/plad.jpg');
source.resize(480, 800);

const { width, height } = source.bitmap;
const rgba = new Uint8Array(source.bitmap.data);

for (const [name, options] of Object.entries(PALETTES)) {
  const before = new Uint8Array(rgba);
  const output = dither(rgba, width, height, options);

  assert.strictEqual(output.length, rgba.length, `${name}: output length preserved`);

  // RgbQuant diffuses error in place; dither() must copy first. Without this
  // the caller's pixels are destroyed and later calls quantise a dithered image.
  assert.deepStrictEqual(rgba, before, `${name}: input buffer left untouched`);

  const allowed = new Set(options.palette.map(([r, g, b]) => `${r},${g},${b}`));
  const seen = new Set();

  for (let i = 0; i < output.length; i += 4) {
    seen.add(`${output[i]},${output[i + 1]},${output[i + 2]}`);
  }

  const stray = [...seen].filter(colour => !allowed.has(colour));
  assert.deepStrictEqual(stray, [], `${name}: every pixel is a palette colour`);
  assert.ok(seen.size > 1, `${name}: image is not a flat fill`);

  // Adjacent pixels must differ somewhere, or no dithering actually happened.
  let alternations = 0;
  for (let i = 0; i < output.length - 4; i += 4) {
    if (output[i] !== output[i + 4]) alternations++;
  }
  assert.ok(alternations > width, `${name}: Floyd-Steinberg produced a dither pattern`);

  const out = source.clone();
  out.bitmap.data = Buffer.from(output);
  await mkdir(OUTPUT_DIR, { recursive: true });
  const file = `${OUTPUT_DIR}/dither-${options.colors}-colour.png`;
  await out.writeAsync(file);

  console.log(
    `${name}: OK - ${seen.size}/${options.palette.length} palette colours used, ` +
      `${alternations} alternations -> ${file}`
  );
}
