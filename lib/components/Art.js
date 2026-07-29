import { h } from './jsx.js';
import { stripUrls } from './text.js';

/**
 * `url` is a data URL - satori cannot fetch remote images itself.
 * The old CSS brightness/saturate/contrast filter has been dropped.
 */
export const Art = ({ art }) => {
  const description = stripUrls(art.text).split(',').slice(0, 3).join(',');

  const children = [
    h('div', {
      style: {
        display: 'flex',
        flex: 1,
        backgroundImage: `url(${art.url})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      },
    }),
  ];

  if (description) {
    children.push(h('div', { style: { fontSize: 14, marginTop: 6 } }, description));
  }

  return h('div', { style: { display: 'flex', flexDirection: 'column', flex: 1 } }, children);
};
