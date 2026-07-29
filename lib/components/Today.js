import { h } from './jsx.js';

const TIME_ZONE = 'Europe/London';

const getOrdinal = number => {
  const ordinals = {
    one: 'st',
    two: 'nd',
    few: 'rd',
    many: 'th',
    zero: 'th',
    other: 'th',
  };
  const pr = new Intl.PluralRules('en-GB', { type: 'ordinal' });
  return `${number}${ordinals[pr.select(number)]}`;
};

export const formatDate = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: TIME_ZONE,
  }).formatToParts(date);

  return parts.reduce(
    (acc, { type, value }) => acc + (type === 'day' ? getOrdinal(value) : value),
    ''
  );
};

export const Today = ({ date }) =>
  h(
    'div',
    { style: { fontSize: 36, fontWeight: 700, marginBottom: 12 } },
    formatDate(date)
  );
