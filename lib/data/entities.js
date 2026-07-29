/**
 * Upstream feeds return HTML-encoded text (the BBC headlines use `&#x27;` for
 * apostrophes, for example). Rendering used to go through a browser, but text
 * nodes never decoded these either - they were visible in the old dashboard
 * too. There is no DOM on Workers, so decoding is done here.
 */

const NAMED = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  pound: '£',
  euro: '€',
  deg: '°',
  eacute: 'é',
  egrave: 'è',
  uuml: 'ü',
  ouml: 'ö',
  auml: 'ä',
  ccedil: 'ç',
};

const fromCodePoint = code =>
  code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';

export const decodeEntities = (str = '') =>
  str.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body) => {
    const token = body.toLowerCase();

    if (token.startsWith('#x')) return fromCodePoint(parseInt(body.slice(2), 16)) || match;
    if (token.startsWith('#')) return fromCodePoint(parseInt(body.slice(1), 10)) || match;

    return NAMED[token] ?? match;
  });
