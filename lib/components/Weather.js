import { h } from './jsx.js';
import { iconMap } from './weather-icons.js';

export const Weather = ({ weather }) =>
  h(
    'div',
    {
      style: {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 26,
      },
    },
    [
      h(
        'div',
        { style: { fontFamily: 'WeatherIcons', fontSize: 64, marginRight: 20 } },
        iconMap[weather.icon] ?? ''
      ),
      h('div', { style: { display: 'flex', flexDirection: 'column' } }, [
        h('div', { style: { fontSize: 32, fontWeight: 700 } }, weather.city),
        h('div', { style: { fontSize: 26 } }, weather.description),
      ]),
      h('div', { style: { fontSize: 46, marginLeft: 20 } }, `${weather.temp}°`),
    ]
  );
