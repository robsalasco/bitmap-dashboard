import { decodeEntities } from './entities.js';

const NEWS_URL = 'https://newsapi.org/v2/top-headlines?sources=bbc-news';

export const getNews = async env => {
  const response = await fetch(`${NEWS_URL}&apiKey=${env.news_key}`, {
    // newsapi rejects requests without a User-Agent.
    headers: { 'User-Agent': 'bitmap-dashboard' },
  });

  if (!response.ok) {
    throw new Error(`newsapi responded ${response.status}`);
  }

  const { articles } = await response.json();

  if (!articles?.length) {
    throw new Error('newsapi returned no articles');
  }

  return articles.map(({ title }) => title).filter(Boolean).map(decodeEntities);
};
