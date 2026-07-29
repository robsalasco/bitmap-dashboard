import RgbQuant from './rgbquant.js';

/**
 * RgbQuant reads pixels through a canvas-shaped interface. Rather than patch
 * the vendored library, raw RGBA is wrapped in the minimum shape it probes:
 * `width`/`height` plus a context exposing `getImageData`. This keeps
 * rgbquant.js byte-identical to the original apart from its module wrapper.
 */
const asImageSource = (rgba, width, height) => ({
  width,
  height,
  getContext: () => ({
    getImageData: () => ({ width, height, data: rgba }),
  }),
});

/**
 * Quantises to the configured palette with Floyd-Steinberg dithering.
 * Returns RGBA in the same layout it was given.
 *
 * RgbQuant diffuses error back into the buffer it is given, so the input is
 * always copied first - otherwise the caller's pixels are destroyed and any
 * second call dithers an already-quantised image.
 */
export const dither = (rgba, width, height, options) => {
  const pixels = new Uint8Array(rgba);
  const source = asImageSource(pixels, width, height);
  const quant = new RgbQuant(options);

  quant.sample(source);

  return new Uint8Array(quant.reduce(source));
};
