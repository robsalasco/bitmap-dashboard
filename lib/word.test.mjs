/**
 * Checks the HTML parsing that replaced Workers' HTMLRewriter. Merriam-Webster
 * blocks non-Cloudflare IPs, so this runs against a fixture matching the
 * structure the live page uses.
 *
 * Run with: node lib/word.test.mjs
 */
import assert from 'node:assert';
import { parseWordOfDay } from './data/word.js';

const fixture = `
<!doctype html><html><body>
  <div class="word-header">
    <h1 class="word-header-txt">kludge</h1>
    <span class="main-attr">noun</span>
    <span class="word-syllables">KLOOJ</span>
  </div>
  <div class="wod-definition-container">
    <p>A kludge is a haphazard or makeshift solution to a problem.</p>
    <p>// Andy knocked out a hasty kludge to circumvent the glitch.</p>
    <p><a href="/dictionary/kludge">See the entry &gt;</a></p>
  </div>
  <div class="did-you-know-wrapper">
    <p>Origins of kludge are uncertain &mdash; fittingly.</p>
    <p>The writer Jackson W. Granholm offered his own.</p>
  </div>
</body></html>`;

const result = parseWordOfDay(fixture);

assert.strictEqual(result.word, 'kludge');
assert.strictEqual(result.type, 'noun');
assert.strictEqual(result.pronunciation, 'KLOOJ');

// The trailing "see the entry" link is dropped, as the original scrape did.
assert.strictEqual(result.definitions.length, 2, 'definition count');
assert.strictEqual(
  result.definitions[0],
  'A kludge is a haphazard or makeshift solution to a problem.'
);
assert.ok(
  !result.definitions.some(def => def.includes('See the entry')),
  'trailing entry link dropped'
);

assert.strictEqual(result.etymology.length, 2, 'etymology count');
// Entities decoded during parsing, matching the Workers behaviour.
assert.strictEqual(result.etymology[0], 'Origins of kludge are uncertain — fittingly.');

assert.throws(
  () => parseWordOfDay('<html><body><p>nothing here</p></body></html>'),
  /markup changed/,
  'missing word header is a clear error, not a blank render'
);

console.log('word-of-day parsing OK: 4 fields, entities decoded, entry link dropped');
