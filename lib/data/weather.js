const WEATHERBIT_URL = 'https://api.weatherbit.io/v2.0/current';

export const getWeather = async env => {
  const url = `${WEATHERBIT_URL}?city=peterborough&country=uk&key=${env.weatherbit_api_key}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`weatherbit responded ${response.status}`);
  }

  const { data } = await response.json();
  const result = data?.[0];

  if (!result) {
    throw new Error('weatherbit returned no observations');
  }

  return {
    city: result.city_name,
    temp: result.temp,
    icon: result.weather?.icon,
    description: result.weather?.description,
  };
};
