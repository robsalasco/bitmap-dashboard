import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import satori from 'satori';
import { Resvg, initWasm } from '@resvg/resvg-wasm';

import { h } from './components/jsx.js';
import { Page } from './components/Page.js';

// Relative paths under lib/ so Vercel's `includeFiles` glob covers them.
// The wasm is copied here by scripts/copy-wasm.mjs at build time.
const asset = relative => fileURLToPath(new URL(relative, import.meta.url));

// Atkinson Hyperlegible, from the Braille Institute, is designed to keep
// similar glyphs distinguishable (I/l/1, O/0) at low resolution - which is the
// whole problem on a 1-bit panel. No italic is bundled; nothing uses one.
const FONT_FILES = [
  { name: 'Atkinson', file: 'Atkinson-Regular.ttf', weight: 400, style: 'normal' },
  { name: 'Atkinson', file: 'Atkinson-Bold.ttf', weight: 700, style: 'normal' },
  { name: 'WeatherIcons', file: 'weathericons.ttf', weight: 400, style: 'normal' },
];

// Font parsing dominates a cold start, so both the fonts and the wasm module
// are loaded once and reused for the life of the process.
let fontsPromise;
const loadFonts = () => {
  if (!fontsPromise) {
    fontsPromise = Promise.all(
      FONT_FILES.map(async ({ name, file, weight, style }) => ({
        name,
        weight,
        style,
        data: await readFile(asset(`./fonts/${file}`)),
      }))
    );
  }
  return fontsPromise;
};

let wasmPromise;
const ensureWasm = () => {
  if (!wasmPromise) {
    wasmPromise = readFile(asset('./assets/resvg.wasm')).then(initWasm);
  }
  return wasmPromise;
};

/**
 * Renders a device configuration via satori (layout -> SVG) and resvg
 * (SVG -> raster). No browser involved.
 */
const renderPage = async ({ config, data, charge }) => {
  const { width, height } = config.dimensions;

  const svg = await satori(h(Page, { config, data, charge }), {
    width,
    height,
    fonts: await loadFonts(),
  });

  await ensureWasm();

  return new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render();
};

/** Raw RGBA pixels, ready for dithering and BMP encoding. */
export const renderToRgba = async options => {
  const rendered = await renderPage(options);

  return {
    pixels: rendered.pixels,
    width: rendered.width,
    height: rendered.height,
  };
};
