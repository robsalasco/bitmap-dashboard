/**
 * Verifies the 1-bit BMP path against the firmware that consumes it.
 *
 * `decodeAsGxEPD2` below is a faithful port of the BMP reader in
 * dashboard-client.ino (the palette walk at lines 448-466, the `case 1:`
 * unpacking at 538-552, and the row packing at 555-573). Both the 24-bit and
 * 1-bit encodings are pushed through it and asserted to produce identical
 * display rows, so switching depth cannot change what the panel shows.
 *
 * Run with: node lib/bmp1.test.mjs
 */
import assert from 'node:assert';
import { encodeBmp, isWhitish } from './bmp.js';

/**
 * Returns the packed mono rows GxEPD2 would hand to display.writeImage(),
 * one bit per pixel, 1 = white, MSB first - exactly as the sketch builds them.
 */
const decodeAsGxEPD2 = bmp => {
  const view = new DataView(bmp.buffer, bmp.byteOffset, bmp.byteLength);

  assert.strictEqual(view.getUint16(0, false), 0x424d, 'BM signature');

  const imageOffset = view.getUint32(10, true);
  const width = view.getUint32(18, true);
  const height = Math.abs(view.getInt32(22, true));
  const planes = view.getUint16(26, true);
  const depth = view.getUint16(28, true);
  const format = view.getUint32(30, true);

  assert.strictEqual(planes, 1, 'planes');
  assert.ok(format === 0 || format === 3, 'uncompressed');

  // uint32_t rowSize = (width * depth / 8 + 3) & ~3;
  // if (depth < 8) rowSize = ((width * depth + 8 - depth) / 8 + 3) & ~3;
  const rowSize =
    depth < 8
      ? ((Math.floor((width * depth + 8 - depth) / 8) + 3) & ~3)
      : ((Math.floor((width * depth) / 8) + 3) & ~3);

  // Palette walk for depth <= 8, building mono_palette_buffer.
  const monoPalette = [];
  if (depth <= 8) {
    // bytes_read += skip(client, imageOffset - (4 << depth) - bytes_read)
    let p = imageOffset - (4 << depth);
    for (let pn = 0; pn < 1 << depth; pn++) {
      const blue = bmp[p++];
      const green = bmp[p++];
      const red = bmp[p++];
      p++;
      monoPalette[pn] = isWhitish(red, green, blue);
    }
  }

  const bitshift = 8 - depth;
  const bitmask = depth < 8 ? 0xff >> depth : 0xff;
  const rows = [];

  for (let row = 0; row < height; row++) {
    let inIdx = imageOffset + row * rowSize;
    let inByte = 0;
    let inBits = 0;
    let outByte = 0xff; // white
    const out = [];

    for (let col = 0; col < width; col++) {
      let whitish;

      if (depth === 24) {
        const blue = bmp[inIdx++];
        const green = bmp[inIdx++];
        const red = bmp[inIdx++];
        whitish = isWhitish(red, green, blue);
      } else {
        if (inBits === 0) {
          inByte = bmp[inIdx++];
          inBits = 8;
        }
        const pn = (inByte >> bitshift) & bitmask;
        whitish = monoPalette[pn];
        inByte = (inByte << depth) & 0xff; // uint8_t truncation in C
        inBits -= depth;
      }

      if (!whitish) outByte &= ~(0x80 >> col % 8) & 0xff;

      if (col % 8 === 7 || col === width - 1) {
        out.push(outByte);
        outByte = 0xff;
      }
    }

    rows.push(out);
  }

  return { width, height, rows };
};

const buildGradient = (width, height) => {
  const rgba = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      // Sweeps through the threshold so boundary pixels are exercised, with
      // some colour so the sum-of-channels rule is not trivially grey.
      const level = Math.round(((x + y * 3) % 32) * (255 / 31));
      rgba[i] = level;
      rgba[i + 1] = Math.min(255, level + 20);
      rgba[i + 2] = Math.max(0, level - 20);
      rgba[i + 3] = 255;
    }
  }

  return rgba;
};

// --- 1. Identical display output at both depths ----------------------------

for (const [width, height] of [
  [800, 480], // the real panel
  [13, 3], // odd width: exercises row padding and the w%8 tail byte
]) {
  const rgba = buildGradient(width, height);

  const trueColour = decodeAsGxEPD2(encodeBmp(rgba, width, height, 24));
  const mono = decodeAsGxEPD2(encodeBmp(rgba, width, height, 1));

  assert.strictEqual(mono.width, width, `${width}x${height}: width`);
  assert.strictEqual(mono.height, height, `${width}x${height}: height`);
  assert.deepStrictEqual(
    mono.rows,
    trueColour.rows,
    `${width}x${height}: 1-bit and 24-bit produce identical display rows`
  );
}

// --- 2. Header is what GxEPD2 expects --------------------------------------

const panel = encodeBmp(buildGradient(800, 480), 800, 480, 1);
const view = new DataView(panel.buffer, panel.byteOffset, panel.byteLength);

assert.strictEqual(view.getUint16(28, true), 1, 'bits per pixel');
assert.strictEqual(view.getUint32(10, true), 62, 'pixel offset leaves room for the palette');
assert.strictEqual(view.getInt32(22, true), -480, 'top-down rows');
assert.strictEqual(view.getUint32(30, true), 0, 'uncompressed');
assert.strictEqual(view.getUint32(46, true), 2, 'palette colour count');

// The sketch seeks the palette at imageOffset - (4 << depth); entry 0 must be
// black and entry 1 white or every pixel inverts.
assert.deepStrictEqual([...panel.slice(54, 58)], [0, 0, 0, 0], 'palette entry 0 is black');
assert.deepStrictEqual(
  [...panel.slice(58, 62)],
  [255, 255, 255, 0],
  'palette entry 1 is white'
);

// --- 3. Size ---------------------------------------------------------------

const expectedSize = 62 + 100 * 480; // 100-byte rows, already 4-byte aligned
assert.strictEqual(panel.length, expectedSize, 'encoded size');

const trueColourSize = encodeBmp(buildGradient(800, 480), 800, 480, 24).length;

assert.throws(() => encodeBmp(new Uint8Array(4), 1, 1, 4), /Unsupported bit depth/);

console.log(
  `1-bit BMP OK: identical display rows at 800x480 and 13x3, ` +
    `${panel.length.toLocaleString()} bytes vs ${trueColourSize.toLocaleString()} ` +
    `(${(trueColourSize / panel.length).toFixed(1)}x smaller)`
);
