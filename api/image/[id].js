import { getConfig } from '../../lib/config.js';
import { generateBmp } from '../../lib/generate.js';

const CACHE_SECONDS = 600;

export default async function handler(req, res) {
  const { id, charge = '0' } = req.query;
  const config = getConfig(id);

  if (!config) {
    return res.status(404).send(`Unknown configuration: ${id}`);
  }

  try {
    const bmp = await generateBmp(config, charge);

    // Vercel's CDN caches on these headers, which replaces the memcached layer
    // the Express version used. The TTL stays below the device's poll interval
    // so every poll still gets a freshly rendered image.
    res.setHeader('Content-Type', 'image/bmp');
    res.setHeader('Cache-Control', `public, s-maxage=${config.cacheSeconds ?? CACHE_SECONDS}`);

    return res.status(200).send(bmp);
  } catch (error) {
    console.error(error);
    return res.status(500).send(error.message);
  }
}
