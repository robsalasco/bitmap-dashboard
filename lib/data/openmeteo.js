const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';

const DEFAULTS = { lat: '-33.45', lon: '-70.67', city: 'Santiago' };

// WMO weather code -> [weatherbit icon base, description]. Bases exist in iconMap.
const WMO = [
  [[0], 'c01', 'despejado'],
  [[1], 'c02', 'mayormente despejado'],
  [[2], 'c03', 'parcialmente nublado'],
  [[3], 'c04', 'nublado'],
  [[45, 48], 'a05', 'niebla'],
  [[51, 53, 55, 56, 57], 'd01', 'llovizna'],
  [[61, 63, 66, 80, 81], 'r01', 'lluvia'],
  [[65, 67, 82], 'r03', 'lluvia fuerte'],
  [[71, 73, 77, 85], 's01', 'nieve'],
  [[75, 86], 's04', 'nevada fuerte'],
  [[95, 96, 99], 't01', 'tormenta'],
];

const lookup = code => WMO.find(([codes]) => codes.includes(code));

export const wmoToIcon = (code, isDay) => {
  const base = lookup(code)?.[1] ?? 'u00';
  return `${base}${isDay ? 'd' : 'n'}`;
};

const timeoutMs = env => Number(env.MINI_FETCH_TIMEOUT_MS) || 4000;

const fallback = city => ({ city, temp: '--', icon: '', description: 'sin datos' });

export const getMiniWeather = async (env = {}, fetchImpl = fetch) => {
  const city = env.MINI_CITY || DEFAULTS.city;
  const lat = env.MINI_LAT || DEFAULTS.lat;
  const lon = env.MINI_LON || DEFAULTS.lon;

  try {
    const url = `${OPEN_METEO_URL}?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day&timezone=auto`;
    const response = await fetchImpl(url, {
      signal: AbortSignal.timeout(timeoutMs(env)),
    });

    if (!response.ok) {
      return fallback(city);
    }

    const { current } = await response.json();

    return {
      city,
      temp: Math.round(current.temperature_2m),
      icon: wmoToIcon(current.weather_code, Boolean(current.is_day)),
      description: lookup(current.weather_code)?.[2] ?? '',
    };
  } catch {
    return fallback(city);
  }
};
