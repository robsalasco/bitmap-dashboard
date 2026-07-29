# bitmap-dashboard

Renders the e-paper dashboard as a BMP on Vercel, with no browser involved.

```
config -> fetch upstream data
       -> satori    (layout -> SVG, flexbox + text wrapping)
       -> resvg     (SVG -> RGBA pixels, WASM)
       -> RgbQuant  (Floyd-Steinberg dithering to the display palette)
       -> rotate    (portrait panels are fed landscape pixel data)
       -> BMP       (1-bit for the b/w panel, 24-bit for the 7-colour one)
       -> CDN cache (s-maxage=600)
```

This replaces the original Express + Apollo + Puppeteer + skia-canvas server.
Chromium screenshotted a React page that mostly laid out text; satori does that
layout directly, so the browser, the client bundle and the GraphQL layer that
fed it are all gone.

## Routes

| Route | Description |
| --- | --- |
| `GET /image/:id` | BMP for the device, rotated for the panel. CDN-cached 600s. `?charge=0-100` drives the battery indicator. |
| `GET /preview/:id` | The same pixels, unrotated and uncached, so it reads the right way up in a browser. |

There is deliberately no PNG output. An anti-aliased preview shows greys the
1-bit panel cannot display, which makes it misleading for judging fonts or fine
detail - the preview is the real thing, just the right way up.

`:id` is a key in `config.js`: `one`, `word`, `artbw`, `art`. Both routes are
rewrites onto `api/image/[id].js` and `api/preview/[id].js`.

## Local development

```sh
npm run dev:local   # plain Node server on :3000, same handlers and routes
npm test            # BMP parity, dithering, entity decoding, word parsing
```

`scripts/serve.mjs` exists because `vercel dev` needs an authenticated, linked
project. It mounts the real handlers behind the request/response shape Vercel's
Node runtime provides and applies the rewrites from `vercel.json`.

Secrets come from `.env` locally (gitignored). For deploys, set them with
`vercel env add`: `weatherbit_api_key`, `news_key`, `rapid_api_key`,
`rapid_api_host_instagram`.

## Layout

- `api/` - the two Vercel functions, thin wrappers over `lib/generate.js`
- `lib/components/` - satori components, built with the `h()` factory in `jsx.js`
- `lib/data/` - upstream fetchers, one per source
- `lib/fonts/` - Atkinson Hyperlegible (400/700) and the converted weather icon font
- `lib/assets/` - resvg wasm, copied from node_modules by `scripts/copy-wasm.mjs`

## Notes on the implementation

- **No JSX.** Components call `h()` directly. Plain Node cannot run `.jsx`, so
  dropping the syntax means local dev and tests need no build step, and nothing
  depends on how the platform's bundler is configured.
- **Fonts are bundled, not fetched.** Satori needs real font data and does not
  accept WOFF2, so `weathericons.ttf` is converted from the original
  `weathericons-regular-webfont.woff2`. Fonts and wasm are loaded once per
  process, since font parsing dominates a cold start.
- **Body text is Atkinson Hyperlegible.** The original rendered
  `font-family: sans-serif` in headless Chromium, which resolved to DejaVu Sans.
  Atkinson is designed to keep similar glyphs apart (I/l/1, O/0) at low
  resolution, which is exactly the failure mode on a 1-bit panel where
  thresholding removes all anti-aliasing. It is also 107KB against DejaVu's
  1.4MB. No italic face is bundled - `Word.js` renders the part of speech
  upright rather than letting satori synthesise a slant.
- **`includeFiles` in `vercel.json` is load bearing.** Vercel's file tracing
  will not follow the runtime `readFile` calls, so `lib/{fonts,assets}/**` is
  declared explicitly.
- **Satori has no `::first-letter`, `filter`, or `calc()`.** The uppercase rule
  is done in JS (`components/text.js`), the battery's pseudo-elements are real
  elements at computed sizes, and the artwork's brightness/contrast filter was
  dropped.
- **1-bit output for the black/white panel.** The device is a GDEW075T7 driven
  by `GxEPD2_BW`, so it can only show black or white. Its BMP reader thresholds
  24-bit input with `(red + green + blue) > 3 * 0x80`; `bmp.js` applies that
  same rule server-side and packs 1 bit per pixel, which is 24x less data
  (48,062 bytes instead of 1,152,054) for an identical picture. `bmp1.test.mjs`
  ports the firmware's reader and asserts both depths yield the same display
  rows. Set per config via `bitDepth`; `art` stays at 24-bit for its 7-colour
  panel.
- **Rotation is lossless.** The old pipeline used jimp's `rotate(90)`, which
  inflated 480x800 to an 802x482 canvas with a transparent border and then
  resampled it back to 800x480 - blurring every frame and destroying the dither
  pattern. `bmp.js` does an exact transposition instead.
- **`rgbquant.js` is unchanged** apart from its module wrapper. It reads pixels
  through a canvas-shaped adapter in `dither.js` rather than skia-canvas.
- **Upstream text is HTML-encoded.** The BBC feed returns `&#x27;` for
  apostrophes; `data/entities.js` decodes it. React text nodes never decoded
  these either, so they were visible in the original dashboard too.

## Known upstream breakage

- **`art` and `artbw` have no working data source.** The RapidAPI
  `instagram-scraper-2022` endpoint has been delisted and returns
  `{"message":"API doesn't exists"}`. The render path itself is verified; only
  the source needs replacing.
- **`word` is expected to fail on Vercel.** Merriam-Webster sits behind a
  Cloudflare bot challenge that serves a 403 to ordinary datacentre and
  residential IPs. It happened to work from a Cloudflare Worker, but not from
  here. The parsing is tested against a fixture in `word.test.mjs`; the fetch
  needs replacing with a real API.
- **`word` content can overflow.** The old pipeline screenshotted `fullPage`, so
  long etymologies produced a taller image that was then squashed to fit. This
  renders at a fixed height and clips instead.
