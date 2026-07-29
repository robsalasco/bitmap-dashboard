import { getConfig } from '../../lib/config.js';
import { generatePreview } from '../../lib/generate.js';

/**
 * Uncached, unrotated version of what /image/:id serves - same pixels, but the
 * right way up in a browser. Everything the panel shows and nothing it cannot.
 */
export default async function handler(req, res) {
  const { id, charge = '0' } = req.query;
  const config = getConfig(id);

  if (!config) {
    return res.status(404).send(`Unknown configuration: ${id}`);
  }

  try {
    const bmp = await generatePreview(config, charge);

    res.setHeader('Content-Type', 'image/bmp');
    res.setHeader('Cache-Control', 'no-store');

    return res.status(200).send(bmp);
  } catch (error) {
    console.error(error);
    return res.status(500).send(error.message);
  }
}
