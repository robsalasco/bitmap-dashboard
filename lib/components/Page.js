import { h } from './jsx.js';
import { componentIds } from '../config.js';
import { Wrapper } from './Wrapper.js';
import { Battery } from './Battery.js';
import { Today } from './Today.js';
import { Weather } from './Weather.js';
import { News } from './News.js';
import { Word } from './Word.js';
import { Art } from './Art.js';

const componentMap = {
  [componentIds.Today]: () => h(Today, null),
  [componentIds.Weather]: data => h(Weather, { weather: data.weather }),
  [componentIds.News]: data => h(News, { news: data.news }),
  [componentIds.Word]: data => h(Word, { word: data.word }),
  [componentIds.Art]: data => h(Art, { art: data.art }),
};

export const Page = ({ config, data, charge }) =>
  h(
    Wrapper,
    { width: config.dimensions.width, height: config.dimensions.height },
    // Flat array: satori is not guaranteed to flatten nested children.
    [h(Battery, { charge }), ...config.components.map(id => componentMap[id](data))]
  );
