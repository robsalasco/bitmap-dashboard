import { parse } from 'node-html-parser';

import { decodeEntities } from './entities.js';

const WORD_OF_DAY_URL = 'https://www.merriam-webster.com/word-of-the-day';

const text = node => decodeEntities(node?.textContent?.trim() ?? '');

/** Extracts the word of the day from Merriam-Webster's markup. */
export const parseWordOfDay = html => {
  const root = parse(html);
  const word = text(root.querySelector('.word-header-txt'));

  if (!word) {
    throw new Error('merriam-webster markup changed: no .word-header-txt found');
  }

  const definitions = root.querySelectorAll('.wod-definition-container > p').map(text);
  definitions.pop(); // trailing "see the entry" link, as in the original scrape

  return {
    word,
    type: text(root.querySelector('.main-attr')),
    pronunciation: text(root.querySelector('.word-syllables')),
    definitions,
    etymology: root.querySelectorAll('.did-you-know-wrapper > p').map(text),
  };
};

/**
 * Merriam-Webster sits behind a Cloudflare bot challenge. The request below
 * succeeds from Cloudflare's own network but is served a 403 interstitial from
 * ordinary datacentre and residential IPs, so this is expected to fail on
 * Vercel. The `word` config needs a real API before it can be relied on.
 */
export const getWordOfDay = async () => {
  const response = await fetch(WORD_OF_DAY_URL, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
      Accept: 'text/html',
    },
  });

  if (!response.ok) {
    throw new Error(
      `merriam-webster responded ${response.status} (bot challenge). ` +
        'The word-of-the-day source needs replacing with an API.'
    );
  }

  return parseWordOfDay(await response.text());
};
