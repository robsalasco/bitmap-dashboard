import { loadData } from './data/index.js';
import { renderToRgba } from './render.js';
import { dither } from './dither.js';
import { rotate90, encodeBmp } from './bmp.js';

/**
 * Renders a device configuration to a BMP: satori lays it out, resvg
 * rasterises it, then it is optionally dithered to the display's palette and
 * rotated for portrait panels.
 */
export const generateBmp = async (config, charge, env = process.env) => {
  const rendered = await renderToRgba({ config, data: await loadData(config, env), charge });

  let pixels = rendered.pixels;
  let { width, height } = rendered;

  if (config.dithering) {
    pixels = dither(pixels, width, height, config.dithering);
  }

  // Portrait panels are fed landscape pixel data. Rotating after dithering
  // keeps the dither pattern intact.
  if (config.orientation === 'portrait') {
    ({ pixels, width, height } = rotate90(pixels, width, height));
  }

  return Buffer.from(encodeBmp(pixels, width, height, config.bitDepth));
};

/**
 * The same bits the device gets, but left at page orientation so it reads the
 * right way up in a browser. Deliberately not a PNG: an anti-aliased preview
 * shows greys the panel cannot display, which makes it misleading for judging
 * fonts or fine detail.
 */
export const generatePreview = async (config, charge, env = process.env) => {
  const { pixels, width, height } = await renderToRgba({
    config,
    data: await loadData(config, env),
    charge,
  });

  const out = config.dithering ? dither(pixels, width, height, config.dithering) : pixels;

  return Buffer.from(encodeBmp(out, width, height, config.bitDepth));
};
