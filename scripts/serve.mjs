/**
 * Local dev server for the Vercel functions.
 *
 * `vercel dev` needs an authenticated, linked project. This mounts the same
 * handlers behind a plain Node server with the request/response shape Vercel's
 * Node runtime provides, and applies the rewrites from vercel.json, so the
 * routes match production.
 *
 * Run with: npm run dev:local
 */
import { createServer } from 'node:http';
import dotenv from 'dotenv';

import imageHandler from '../api/image/[id].js';
import previewHandler from '../api/preview/[id].js';

dotenv.config();

const PORT = process.env.PORT || 3000;

const routes = [
  { pattern: /^\/(?:api\/)?image\/([^/]+)$/, handler: imageHandler },
  { pattern: /^\/(?:api\/)?preview\/([^/]+)$/, handler: previewHandler },
];

// Minimal stand-in for Vercel's res helpers.
const wrapResponse = res => {
  res.status = code => {
    res.statusCode = code;
    return res;
  };
  res.send = body => {
    res.end(typeof body === 'string' ? body : Buffer.from(body));
    return res;
  };
  return res;
};

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const route = routes.find(({ pattern }) => pattern.test(url.pathname));

  if (!route) {
    res.writeHead(404).end('Not found');
    return;
  }

  req.query = {
    id: decodeURIComponent(url.pathname.match(route.pattern)[1]),
    ...Object.fromEntries(url.searchParams),
  };

  const started = Date.now();

  try {
    await route.handler(req, wrapResponse(res));
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500).end(error.message);
  }

  console.log(`${res.statusCode} ${req.method} ${url.pathname}${url.search} ${Date.now() - started}ms`);
}).listen(PORT, () => {
  console.log(`Local dashboard server on http://localhost:${PORT}`);
  console.log(`  /preview/one   PNG, page orientation`);
  console.log(`  /image/one     BMP, as the device receives it`);
});
