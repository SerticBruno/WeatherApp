export const WEATHER_CONDITIONS = {
  CLEAR: 'Clear',
  CLOUDS: 'Clouds',
  RAIN: 'Rain',
  DRIZZLE: 'Drizzle',
  THUNDERSTORM: 'Thunderstorm',
  SNOW: 'Snow',
  MIST: 'Mist',
  FOG: 'Fog',
  HAZE: 'Haze',
} as const;

export const WEATHER_CONDITIONS_CRO = {
  Clear: 'Sunčano',
  Clouds: 'Oblačno',
  Rain: 'Kišovito',
  Drizzle: 'Kiša',
  Thunderstorm: 'Oluja',
  Snow: 'Snijeg',
  Mist: 'Magla',
  Fog: 'Magla',
  Haze: 'Izmaglica',
} as const;

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
  },
  WEATHER: {
    CURRENT: '/weather/current',
    FORECAST: '/weather/forecast',
    SEARCH: '/weather/search',
    CITIES: '/weather/cities',
  },
  SEARCHES: {
    HISTORY: '/searches/history',
  },
  STATISTICS: {
    ALL: '/statistics',
    TOP_CITIES: '/statistics/top-cities',
    RECENT: '/statistics/recent',
    CONDITIONS: '/statistics/conditions',
  },
} as const;

// OpenWeatherMap API konfiguracija
export const OPENWEATHER_CONFIG = {
  API_KEY: import.meta.env.VITE_OPENWEATHER_API_KEY || '',
  BASE_URL: 'https://api.openweathermap.org',
  GEOCODING_API: 'https://api.openweathermap.org/geo/1.0/direct',
  WEATHER_API: 'https://api.openweathermap.org/data/2.5',
  ICON_URL: 'https://openweathermap.org/img/wn',
  USE_OPENWEATHER: !!import.meta.env.VITE_OPENWEATHER_API_KEY,
} as const;

