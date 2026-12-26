import { parse } from 'node-html-parser';
import { decodeEntities } from './entities.js';

const RSS_URL = 'https://feeds.bbci.co.uk/news/rss.xml';

const stripCdata = text =>
  text.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1').trim();

export const parseRssTitles = xml =>
  parse(xml)
    .querySelectorAll('item')
    .map(item => item.querySelector('title')?.innerHTML ?? '')
    .map(stripCdata)
    .filter(Boolean)
    .map(decodeEntities);

export const getMiniHeadline = async (env = {}, fetchImpl = fetch) => {
  try {
    const response = await fetchImpl(RSS_URL, {
      headers: { 'User-Agent': 'bitmap-dashboard' },
    });

    if (!response.ok) {
      return '';
    }

    return parseRssTitles(await response.text())[0] ?? '';
  } catch {
    return '';
  }
};
