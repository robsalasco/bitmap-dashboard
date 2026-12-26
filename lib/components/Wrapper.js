import { h } from './jsx.js';

/**
 * Mirrors the old `main` element: full-bleed white page, column layout with
 * the components spread evenly down it.
 */
export const Wrapper = ({ width, height, padding = '24px 12px 16px 12px', children }) =>
  h(
    'div',
    {
      style: {
        width,
        height,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-around',
        position: 'relative',
        padding,
        backgroundColor: '#ffffff',
        color: '#000000',
        fontFamily: 'Atkinson',
        fontSize: 16,
        lineHeight: 1.4,
      },
    },
    children
  );
