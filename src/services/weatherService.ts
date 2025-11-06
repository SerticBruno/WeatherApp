import apiClient from './api';
import { formatUTCDateToYYYYMMDD, formatDateToYYYYMMDD } from '../utils/dateUtils';

export type CurrentWeather = {
  temp: number;
  feels_like: number;
  humidity: number;
  pressure: number;
  description: string;
  icon: string;
  wind_speed: number;
  city: string;
  country: string;
  timezoneOffset?: number; // Timezone offset in seconds from UTC
};

export type ForecastItem = {
  date: string;
  dateTime: string; // Full datetime with time
  hour: number; // Hour of day (0-23) in city's local time
  temp: number;
  temp_min: number;
  temp_max: number;
  humidity: number;
  description: string;
  icon: string;
  wind_speed: number;
  precipitation?: number; // Rain volume in mm
  timezoneOffset?: number; // Timezone offset in seconds from UTC
};

export type WeatherSearch = {
  id: string;
  city: string;
  searchDate: string;
  days: number | null;
  weatherData: ForecastItem[];
};

export type Statistics = {
  topCities: { city: string; count: number }[];
  recentSearches: WeatherSearch[];
  conditionDistribution: { condition: string; count: number }[];
};

export type PaginatedResponse<T> = {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
};

export type City = {
  name: string;
  country: string;
  state?: string;
  lat: number;
  lon: number;
};

// Helper funkcije za mapiranje podataka
const mapForecastItem = (forecast: any): ForecastItem => {
  const dateTime = new Date(forecast.date);
  const hour = dateTime.getHours();
  return {
    date: formatDateToYYYYMMDD(dateTime),
    dateTime: forecast.date,
    hour: hour,
    temp: forecast.temperature,
    temp_min: forecast.minTemperature,
    temp_max: forecast.maxTemperature,
    humidity: forecast.humidity,
    description: forecast.description,
    icon: forecast.icon,
    wind_speed: forecast.windSpeed,
    precipitation: forecast.precipitation ?? undefined,
  };
};

const createCurrentWeatherItem = (item: any): ForecastItem => {
  const dateTime = new Date(item.searchDate);
  const hour = dateTime.getHours();
  return {
    date: formatDateToYYYYMMDD(dateTime),
    dateTime: item.searchDate,
    hour: hour,
    temp: item.temperature,
    temp_min: item.temperature - 2,
    temp_max: item.temperature + 2,
    humidity: 0,
    description: item.description,
    icon: '',
    wind_speed: 0,
  };
};

const mapWeatherSearch = (item: any): WeatherSearch => {
  let weatherData: ForecastItem[] = [];
  
  if (item.forecastData && item.forecastData.length > 0 && item.days !== null) {
    weatherData = item.forecastData.map(mapForecastItem);
  }
  
  if (weatherData.length === 0) {
    weatherData = [createCurrentWeatherItem(item)];
  }
  
  return {
    id: item.id.toString(),
    city: item.cityName,
    searchDate: item.searchDate,
    days: item.days || null,
    weatherData: weatherData,
  };
};

export const weatherService = {
  async getCurrentWeather(city: string): Promise<CurrentWeather> {
    const response = await apiClient.get<any>('/weather/current', {
      params: { city },
    });
    return {
        temp: response.data.temperature,
        feels_like: response.data.feelsLike,
        humidity: response.data.humidity,
        pressure: response.data.pressure,
        description: response.data.description,
        icon: response.data.icon,
        wind_speed: response.data.windSpeed,
        city: response.data.city,
        country: response.data.country,
        timezoneOffset: response.data.timezoneOffset,
      };
  },

  async getCurrentWeatherByCoordinates(lat: number, lon: number): Promise<CurrentWeather> {
    const response = await apiClient.get<any>('/weather/current', {
      params: { lat, lon },
    });
    return {
        temp: response.data.temperature,
        feels_like: response.data.feelsLike,
        humidity: response.data.humidity,
        pressure: response.data.pressure,
        description: response.data.description,
        icon: response.data.icon,
        wind_speed: response.data.windSpeed,
        city: response.data.city,
        country: response.data.country,
        timezoneOffset: response.data.timezoneOffset,
      };
  },

  async reverseGeocode(lat: number, lon: number): Promise<{ city: string; country: string } | null> {
    try {
      const response = await apiClient.get<any>('/weather/reverse-geocode', {
        params: { lat, lon },
      });
      return {
        city: response.data.city,
        country: response.data.country,
      };
    } catch (error: any) {
      console.warn('Reverse geocoding failed:', error);
      return null;
    }
  },

  async getForecast(city: string, lat?: number, lon?: number, days: number = 5, cityName?: string, country?: string): Promise<{ forecast: ForecastItem[]; current?: CurrentWeather }> {
    const params: any = {};
    if (lat !== undefined && lon !== undefined) {
      params.lat = lat;
      params.lon = lon;
      // Pass the original city name and country from search results
      if (cityName) {
        params.cityName = cityName;
      }
      if (country) {
        params.country = country;
      }
    } else {
      params.city = city;
    }
    params.days = days;
    
    const response = await apiClient.get<any>('/weather/forecast', { params });
    
    // Get timezone offset from current weather (in seconds)
    const timezoneOffset = response.data.current?.timezoneOffset ?? 0;
    
    // Map backend ForecastData[] to frontend ForecastItem[]
    // Backend returns UTC times, use them directly without timezone conversion
    const forecast = response.data.forecast.map((item: any) => {
      // Parse UTC datetime from backend
      const utcDateTime = new Date(item.date);
      
      // Get hour in UTC time
      const hour = utcDateTime.getUTCHours();
      
      // Get date in UTC timezone
      const date = formatUTCDateToYYYYMMDD(utcDateTime);
      
      return {
        date: date,
        dateTime: item.date, // Keep original UTC datetime string
        hour: hour, // Hour in UTC time
        temp: item.temperature,
        temp_min: item.minTemperature,
        temp_max: item.maxTemperature,
        humidity: item.humidity,
        description: item.description,
        icon: item.icon,
        wind_speed: item.windSpeed,
        precipitation: item.precipitation ?? undefined,
        timezoneOffset: timezoneOffset, // Include timezone offset for each forecast item (kept for compatibility)
      };
    });
    
    // Map current weather data if available
    const current = response.data.current ? {
      temp: response.data.current.temperature,
      feels_like: response.data.current.feelsLike,
      humidity: response.data.current.humidity,
      pressure: response.data.current.pressure,
      description: response.data.current.description,
      icon: response.data.current.icon,
      wind_speed: response.data.current.windSpeed,
      city: response.data.current.city,
      country: response.data.current.country,
      timezoneOffset: response.data.current.timezoneOffset,
    } : undefined;
    
    return { forecast, current };
  },

  async saveSearch(_city: string, _weatherData: ForecastItem[]): Promise<void> {
    // Backend handles saving automatically - kept for compatibility
  },

  async getSearchHistory(city?: string, startDate?: string, endDate?: string): Promise<WeatherSearch[]> {
    const params: any = {};
    if (city) params.city = city;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    
    const response = await apiClient.get<any[]>('/searchhistory', { params });
    return response.data.map(mapWeatherSearch);
  },

  async getSearchHistoryPaginated(
    page: number = 1, 
    pageSize: number = 10,
    city?: string, 
    startDate?: string, 
    endDate?: string
  ): Promise<PaginatedResponse<WeatherSearch>> {
    const params: any = {
      page,
      pageSize,
    };
    if (city) params.city = city;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    
    const response = await apiClient.get<any>('/searchhistory', { params });
    return {
      items: response.data.items.map(mapWeatherSearch),
      totalCount: response.data.totalCount,
      pageNumber: response.data.pageNumber,
      pageSize: response.data.pageSize,
      totalPages: response.data.totalPages,
      hasPreviousPage: response.data.hasPreviousPage,
      hasNextPage: response.data.hasNextPage,
    };
  },

  async getTopCities(count: number = 3): Promise<{ city: string; count: number }[]> {
    const response = await apiClient.get<any>(`/statistics/top-cities?count=${count}`);
    return response.data.topCities.map((city: any) => ({
      city: city.cityName,
      count: city.searchCount,
    }));
  },

  async getRecentSearches(count: number = 5): Promise<WeatherSearch[]> {
    const response = await apiClient.get<any>(`/statistics/recent-searches?count=${count}`);
    return response.data.recentSearches.map((search: any) => ({
      id: search.id.toString(),
      city: search.cityName,
      searchDate: search.searchDate,
      days: null,
      weatherData: [createCurrentWeatherItem(search)],
    }));
  },

  async getWeatherDistribution(): Promise<{ condition: string; count: number }[]> {
    const response = await apiClient.get<any>('/statistics/weather-distribution');
    return response.data.weatherDistribution.map((dist: any) => ({
      condition: dist.condition,
      count: dist.count,
    }));
  },

  // Keep for backward compatibility (if needed)
  async getStatistics(): Promise<Statistics> {
    const response = await apiClient.get<any>('/statistics');
    return {
      topCities: response.data.topCities.map((city: any) => ({
        city: city.cityName,
        count: city.searchCount,
      })),
      recentSearches: response.data.recentSearches.map(mapWeatherSearch),
      conditionDistribution: response.data.weatherDistribution.map((dist: any) => ({
        condition: dist.condition,
        count: dist.count,
      })),
    };
  },

  async searchCities(query: string): Promise<City[]> {
    const response = await apiClient.get<City[]>('/weather/cities', {
      params: { q: query },
    });
    return response.data;
  },
};

// Default export for compatibility
export default weatherService;

