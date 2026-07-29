import { componentIds } from '../config.js';
import { getWeather } from './weather.js';
import { getNews } from './news.js';
import { getArt } from './art.js';
import { getWordOfDay } from './word.js';

const loaders = {
  [componentIds.Weather]: ['weather', getWeather],
  [componentIds.News]: ['news', getNews],
  [componentIds.Art]: ['art', getArt],
  [componentIds.Word]: ['word', getWordOfDay],
  // Today needs no upstream data.
};

/** Fetches only what the configured components need, concurrently. */
export const loadData = async (config, env) => {
  const required = config.components.map(id => loaders[id]).filter(Boolean);

  const results = await Promise.all(required.map(([, load]) => load(env)));

  return Object.fromEntries(required.map(([key], i) => [key, results[i]]));
};
