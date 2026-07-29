/**
 * Run with: node worker/entities.test.mjs
 */
import assert from 'node:assert';
import { decodeEntities } from './data/entities.js';

const cases = [
  // The exact shape the BBC feed returns.
  [
    'Funeral director breached families&#x27; trust &#x27;on industrial scale&#x27;',
    "Funeral director breached families' trust 'on industrial scale'",
  ],
  ['&#39;quoted&#39;', "'quoted'"],
  ['Marks &amp; Spencer', 'Marks & Spencer'],
  ['caf&eacute;', 'café'],
  ['a &ndash; b &mdash; c', 'a – b — c'],
  ['&lt;tag&gt;', '<tag>'],
  ['&pound;5 &hellip; done', '£5 … done'],
  ['&#X27;uppercase hex&#X27;', "'uppercase hex'"],
  // Unknown or malformed entities are left alone rather than mangled.
  ['100% &unknownentity; intact', '100% &unknownentity; intact'],
  ['bare & ampersand', 'bare & ampersand'],
  ['&#0; null is ignored', '&#0; null is ignored'],
  ['nothing to do here', 'nothing to do here'],
  ['', ''],
];

for (const [input, expected] of cases) {
  assert.strictEqual(decodeEntities(input), expected, `decoding ${JSON.stringify(input)}`);
}

assert.strictEqual(decodeEntities(), '', 'undefined input');

console.log(`entity decoding OK: ${cases.length} cases`);
