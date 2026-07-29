import { h } from './jsx.js';
import { capitalise } from './text.js';

const MAX_HEADLINES = 5;

/**
 * The original markup relied on margin collapsing between the `li` (14px) and
 * its `p` (12px), so the effective gap was 14px, not 26px. Flexbox does not
 * collapse margins, so that single 14px gap is set explicitly here.
 */
export const News = ({ news }) =>
  h(
    'div',
    { style: { display: 'flex', flexDirection: 'column' } },
    news
      .slice(0, MAX_HEADLINES)
      .map(title =>
        h('div', { style: { fontSize: 24, marginBottom: 14 } }, capitalise(title))
      )
  );
