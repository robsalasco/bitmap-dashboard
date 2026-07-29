/**
 * Checks the Worker's BMP encoder against the bmp-js output the old jimp
 * pipeline produced, and checks rotate90 is an exact transposition.
 *
 * Requires the legacy `jimp` dependency. Run with: node worker/bmp.test.mjs
 *
 * Note: this deliberately does NOT reproduce jimp's rotate(90), which inflated
 * 480x800 to an 802x482 canvas with a transparent border and then resampled it
 * back down to 800x480 - blurring the image and destroying the dither pattern.
 * rotate90 here is an exact, lossless transposition.
 */
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { rotate90, encodeBmp } from './bmp.js';

const require = createRequire(import.meta.url);
const Jimp = require('jimp');

const WIDTH = 6;
const HEIGHT = 4;

// Asymmetric, fully distinct pixels so any transposition error shows up.
const source = new Uint8Array(WIDTH * HEIGHT * 4);
for (let y = 0; y < HEIGHT; y++) {
  for (let x = 0; x < WIDTH; x++) {
    const i = (y * WIDTH + x) * 4;
    source[i] = x * 40 + 1; // r
    source[i + 1] = y * 60 + 2; // g
    source[i + 2] = (x + y) * 20 + 3; // b
    source[i + 3] = 255; // a
  }
}

const pixelAt = (rgba, width, x, y) => {
  const i = (y * width + x) * 4;
  return [rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]];
};

// --- 1. Encoder produces byte-identical output to bmp-js --------------------

const jimpImage = await new Promise((resolve, reject) => {
  new Jimp({ data: Buffer.from(source), width: WIDTH, height: HEIGHT }, (err, image) =>
    err ? reject(err) : resolve(image)
  );
});

const expected = await jimpImage.getBufferAsync(Jimp.MIME_BMP);
const actual = encodeBmp(source, WIDTH, HEIGHT);

assert.strictEqual(actual.length, expected.length, 'encoded byte length');
const mismatch = [...expected].findIndex((byte, i) => byte !== actual[i]);
assert.strictEqual(mismatch, -1, `first byte mismatch at offset ${mismatch}`);

// --- 2. rotate90 is an exact counter-clockwise transposition ----------------

const rotated = rotate90(source, WIDTH, HEIGHT);

assert.strictEqual(rotated.width, HEIGHT, 'rotated width');
assert.strictEqual(rotated.height, WIDTH, 'rotated height');

// Counter-clockwise: the source top-right corner becomes the new top-left.
assert.deepStrictEqual(
  pixelAt(rotated.pixels, rotated.width, 0, 0),
  pixelAt(source, WIDTH, WIDTH - 1, 0),
  'top-right -> top-left'
);
assert.deepStrictEqual(
  pixelAt(rotated.pixels, rotated.width, 0, WIDTH - 1),
  pixelAt(source, WIDTH, 0, 0),
  'top-left -> bottom-left'
);
assert.deepStrictEqual(
  pixelAt(rotated.pixels, rotated.width, HEIGHT - 1, 0),
  pixelAt(source, WIDTH, WIDTH - 1, HEIGHT - 1),
  'bottom-right -> top-right'
);

// Every pixel must survive rotation untouched (no resampling).
for (let y = 0; y < HEIGHT; y++) {
  for (let x = 0; x < WIDTH; x++) {
    assert.deepStrictEqual(
      pixelAt(rotated.pixels, rotated.width, y, WIDTH - 1 - x),
      pixelAt(source, WIDTH, x, y),
      `pixel (${x},${y})`
    );
  }
}

console.log(`BMP encoder parity OK: ${actual.length} bytes identical to bmp-js`);
console.log('rotate90 OK: exact counter-clockwise transposition, no resampling');
