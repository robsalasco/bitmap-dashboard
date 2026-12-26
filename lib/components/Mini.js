import { h } from './jsx.js';
import { iconMap } from './weather-icons.js';

const LOCALE = 'es-CL';

const parts = (date, tz, options) =>
  Object.fromEntries(
    new Intl.DateTimeFormat(LOCALE, { timeZone: tz, ...options })
      .formatToParts(date)
      .map(({ type, value }) => [type, value])
  );

export const formatMiniTime = (date, tz) => {
  const { hour, minute } = parts(date, tz, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return `${hour}:${minute}`;
};

export const formatMiniDate = (date, tz) => {
  const { weekday, day, month } = parts(date, tz, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return `${weekday} ${day} ${month}`.replace(/\./g, '');
};

export const Mini = ({ mini }) => {
  const { weather, headline, tz, now } = mini;

  return h(
    'div',
    {
      style: {
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1,
        justifyContent: 'space-between',
      },
    },
    [
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
          },
        },
        [
          h(
            'div',
            { style: { fontSize: 46, fontWeight: 700, lineHeight: 1 } },
            formatMiniTime(now, tz)
          ),
          h(
            'div',
            { style: { fontSize: 16, fontWeight: 700 } },
            formatMiniDate(now, tz)
          ),
        ]
      ),
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'row', alignItems: 'center' } },
        [
          h(
            'div',
            { style: { fontFamily: 'WeatherIcons', fontSize: 30, marginRight: 10 } },
            iconMap[weather.icon] ?? ''
          ),
          h(
            'div',
            { style: { fontSize: 26, fontWeight: 700, marginRight: 10 } },
            `${weather.temp}°`
          ),
          h(
            'div',
            {
              style: {
                fontSize: 14,
                display: 'flex',
                flexDirection: 'column',
                lineHeight: 1.1,
              },
            },
            [
              h('div', { style: { fontWeight: 700 } }, weather.city),
              h('div', null, weather.description),
            ]
          ),
        ]
      ),
      h(
        'div',
        {
          style: {
            fontSize: 12,
            lineHeight: 1.2,
            height: 29,
            overflow: 'hidden',
            display: 'block',
            lineClamp: 2,
            textOverflow: 'ellipsis',
          },
        },
        headline
      ),
    ]
  );
};
