/**
 * BMP encoding and 90-degree rotation over raw RGBA.
 *
 * Two output depths, both BITMAPINFOHEADER, uncompressed, top-down row order
 * (negative height), rows padded to a 4-byte boundary:
 *
 * - 24-bit is byte-for-byte compatible with the bmp-js output the old jimp
 *   pipeline produced.
 * - 1-bit is 24x smaller and is what the GDEW075T7 black/white panel actually
 *   displays. GxEPD2's BMP reader already handles `depth == 1`, so this needs
 *   no firmware change.
 *
 * See bmp.test.mjs.
 */

const HEADER_SIZE = 54;
const INFO_HEADER_SIZE = 40;
const PALETTE_BYTES = 8; // two BGRA entries
const MONO_HEADER_SIZE = HEADER_SIZE + PALETTE_BYTES;

/**
 * The threshold GxEPD2 applies to 24-bit pixels when `with_color` is false:
 * `(red + green + blue) > 3 * 0x80`. Packing 1-bit server-side uses the same
 * rule, so the panel receives exactly the bits it would have computed itself.
 */
export const WHITE_THRESHOLD = 3 * 0x80;

export const isWhitish = (r, g, b) => r + g + b > WHITE_THRESHOLD;

/** Rotates RGBA counter-clockwise, matching jimp's `rotate(90)`. */
export const rotate90 = (rgba, width, height) => {
  const out = new Uint8Array(rgba.length);
  const outWidth = height;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const src = (y * width + x) * 4;
      // Counter-clockwise: (x, y) -> (y, width - 1 - x)
      const dst = ((width - 1 - x) * outWidth + y) * 4;
      out[dst] = rgba[src];
      out[dst + 1] = rgba[src + 1];
      out[dst + 2] = rgba[src + 2];
      out[dst + 3] = rgba[src + 3];
    }
  }

  return { pixels: out, width: height, height: width };
};

/**
 * 1-bit BMP with a two-entry palette: index 0 black, index 1 white, packed
 * MSB-first. GxEPD2 seeks the palette at `imageOffset - (4 << depth)`, so the
 * pixel data must start at 62 with the palette immediately before it.
 */
const encodeMono = (rgba, width, height) => {
  // Each row is ceil(width / 8) bytes, rounded up to a 4-byte boundary.
  const rowBytes = ((width + 31) >> 5) << 2;
  const pixelBytes = rowBytes * height;

  const buffer = new ArrayBuffer(MONO_HEADER_SIZE + pixelBytes);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, MONO_HEADER_SIZE + pixelBytes, true); // file size
  view.setUint32(6, 0, true); // reserved
  view.setUint32(10, MONO_HEADER_SIZE, true); // pixel data offset (62)

  view.setUint32(14, INFO_HEADER_SIZE, true);
  view.setUint32(18, width, true);
  view.setInt32(22, -height, true); // negative => top-down rows
  view.setUint16(26, 1, true); // planes
  view.setUint16(28, 1, true); // bits per pixel
  view.setUint32(30, 0, true); // no compression
  view.setUint32(34, pixelBytes, true);
  view.setUint32(38, 0, true); // horizontal resolution
  view.setUint32(42, 0, true); // vertical resolution
  view.setUint32(46, 2, true); // palette colours
  view.setUint32(50, 2, true); // important colours

  // Palette, BGRA. Entry 0 black, entry 1 white, so a set bit reads as white.
  bytes.set([0, 0, 0, 0], HEADER_SIZE);
  bytes.set([255, 255, 255, 0], HEADER_SIZE + 4);

  for (let y = 0; y < height; y++) {
    const rowStart = MONO_HEADER_SIZE + y * rowBytes;

    for (let x = 0; x < width; x++) {
      const src = (y * width + x) * 4;

      if (isWhitish(rgba[src], rgba[src + 1], rgba[src + 2])) {
        bytes[rowStart + (x >> 3)] |= 0x80 >> (x & 7);
      }
    }
  }

  return bytes;
};

const encodeTrueColour = (rgba, width, height) => {
  // Equivalent to the standard (4 - (width * 3) % 4) % 4 since 3w = -w (mod 4).
  const padding = width % 4;
  const rowBytes = width * 3 + padding;
  const pixelBytes = height * rowBytes;

  const buffer = new ArrayBuffer(HEADER_SIZE + pixelBytes);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, HEADER_SIZE + pixelBytes, true); // file size
  view.setUint32(6, 0, true); // reserved
  view.setUint32(10, HEADER_SIZE, true); // pixel data offset

  view.setUint32(14, INFO_HEADER_SIZE, true);
  view.setUint32(18, width, true);
  view.setInt32(22, -height, true); // negative => top-down rows
  view.setUint16(26, 1, true); // planes
  view.setUint16(28, 24, true); // bits per pixel
  view.setUint32(30, 0, true); // no compression
  view.setUint32(34, pixelBytes, true);
  view.setUint32(38, 0, true); // horizontal resolution
  view.setUint32(42, 0, true); // vertical resolution
  view.setUint32(46, 0, true); // palette colours
  view.setUint32(50, 0, true); // important colours

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const src = (y * width + x) * 4;
      const dst = HEADER_SIZE + y * rowBytes + x * 3;
      bytes[dst] = rgba[src + 2]; // blue
      bytes[dst + 1] = rgba[src + 1]; // green
      bytes[dst + 2] = rgba[src]; // red
    }
  }

  return bytes;
};

/**
 * Encodes RGBA as a BMP at the requested depth. 1-bit for black/white panels,
 * 24-bit for the 7-colour one.
 */
export const encodeBmp = (rgba, width, height, bitDepth = 24) => {
  if (bitDepth === 1) return encodeMono(rgba, width, height);
  if (bitDepth === 24) return encodeTrueColour(rgba, width, height);

  throw new Error(`Unsupported bit depth: ${bitDepth}`);
};
