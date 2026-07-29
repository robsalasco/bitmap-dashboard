import { h } from './jsx.js';
import { capitalise } from './text.js';

const Paragraph = ({ children }) =>
  h('div', { style: { fontSize: 22, marginBottom: 12 } }, capitalise(children));

export const Word = ({ word }) => {
  const body = word.definitions.map(def => h(Paragraph, null, def));

  if (word.etymology.length) {
    body.push(
      h('div', { style: { display: 'flex', flexDirection: 'column' } }, [
        h('div', { style: { fontSize: 22, fontWeight: 700, marginBottom: 12 } }, 'Etymology'),
        ...word.etymology.map(txt => h(Paragraph, null, txt)),
      ])
    );
  }

  return h('div', { style: { display: 'flex', flexDirection: 'column' } }, [
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        },
      },
      [
        h('div', { style: { fontSize: 22 } }, 'Word of the Day'),
        h('div', { style: { fontSize: 42, fontWeight: 700, margin: '8px 0' } }, word.word),
        h('div', { style: { display: 'flex', flexDirection: 'row', fontSize: 20 } }, [
          // No italic face is bundled, so this stays upright rather than
          // letting satori fall back to a synthesised slant.
          h('div', null, word.type),
          // satori trims leading whitespace in text nodes, so the gap is a margin
          h('div', { style: { marginLeft: 6 } }, word.pronunciation),
        ]),
      ]
    ),
    h('div', { style: { display: 'flex', flexDirection: 'column' } }, body),
  ]);
};
