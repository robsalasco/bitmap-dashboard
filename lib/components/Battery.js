import { h } from './jsx.js';

const WIDTH = 32;
const HEIGHT = 15;
const BORDER = 2;
const LOW_CHARGE = 15;

// The old component drew the fill and the terminal nub with ::before/::after
// and calc(). Satori has neither, so both are real elements at computed sizes.
const INNER_WIDTH = WIDTH - BORDER * 2;
const INNER_HEIGHT = HEIGHT - BORDER * 2;

export const Battery = ({ charge = 0 }) => {
  const level = Math.min(100, Math.max(0, Number(charge) || 0));
  const fillWidth = Math.max(0, (INNER_WIDTH * level) / 100 - 2);

  return h(
    'div',
    {
      style: {
        display: 'flex',
        position: 'absolute',
        top: 6,
        right: 6,
        width: WIDTH,
        height: HEIGHT,
        border: `${BORDER}px solid #000000`,
        borderRadius: 3,
      },
    },
    [
      h('div', {
        style: {
          position: 'absolute',
          left: 1,
          top: 1,
          height: INNER_HEIGHT - 2,
          width: fillWidth,
          borderRadius: 3,
          backgroundColor: level < LOW_CHARGE ? '#ff0000' : '#008000',
        },
      }),
      h('div', {
        style: {
          position: 'absolute',
          right: -4.8,
          top: (INNER_HEIGHT - 9) / 2,
          height: 9,
          width: 4.8,
          borderRadius: 3,
          backgroundColor: '#000000',
        },
      }),
    ]
  );
};
