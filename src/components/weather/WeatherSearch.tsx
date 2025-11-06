import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { weatherService } from '../../services/weatherService';
import type { ForecastItem, City, CurrentWeather } from '../../services/weatherService';
import { getBackgroundImage, createBackgroundStyle } from '../../utils/weatherUtils';
import { formatCityTime } from '../../utils/dateUtils';
import CitySearch from './CitySearch';
import Spinner from '../Spinner';
import './WeatherSearch.css';

interface WeatherSearchProps {
  onForecastData: (data: ForecastItem[], city: string) => void;
}

const WeatherSearch = ({ onForecastData }: WeatherSearchProps) => {
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentWeather, setCurrentWeather] = useState<CurrentWeather | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [days, setDays] = useState<number>(5);

  // Update current time every second
  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(formatCityTime(currentWeather?.timezoneOffset));
    };

    updateTime(); // Initial update
    const interval = setInterval(updateTime, 1000); // Update every second

    return () => clearInterval(interval);
  }, [currentWeather?.timezoneOffset]);

  const handleCitySelect = (city: City) => {
    setSelectedCity(city);
    setError('');
    setCurrentWeather(null); // Reset current weather when selecting new city
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedCity) {
      setError('Molimo odaberite grad iz liste');
      return;
    }

    setLoading(true);

    try {
      // Use coordinates if available (more reliable than city name)
      // Fallback to city name if coordinates are not available
      let forecastData;
      
      if (selectedCity.lat && selectedCity.lon) {
        console.log('Searching forecast using coordinates:', selectedCity.lat, selectedCity.lon);
        try {
          // Pass the original city name and country from search results to ensure correct saving
          forecastData = await weatherService.getForecast('', selectedCity.lat, selectedCity.lon, days, selectedCity.name, selectedCity.country);
        } catch (coordError: any) {
          console.log('Coordinates failed, trying with city name');
          // Fallback to city name
          const cityName = selectedCity.name;
          forecastData = await weatherService.getForecast(cityName, undefined, undefined, days);
        }
      } else {
        // Use city name format: "City,Country" (e.g., "Sisak,hr")
        const cityName = selectedCity.state
          ? `${selectedCity.name},${selectedCity.state},${selectedCity.country.toLowerCase()}`
          : `${selectedCity.name},${selectedCity.country.toLowerCase()}`;
        
        console.log('Searching forecast for city:', cityName);
        forecastData = await weatherService.getForecast(cityName, undefined, undefined, days);
      }

      // Display current weather if available
      if (forecastData.current) {
        setCurrentWeather(forecastData.current);
      } else {
        setCurrentWeather(null);
      }

      onForecastData(forecastData.forecast, selectedCity.name);

      // Spremi pretragu u bazu
      await weatherService.saveSearch(selectedCity.name, forecastData.forecast);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Nemoguće dohvatiti vremensku prognozu. Provjerite odabrani grad.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="weather-search">
      <form onSubmit={handleSubmit} className="search-form">
        <div className="search-input-group">
          <div className="city-search-wrapper">
            <CitySearch onCitySelect={handleCitySelect} selectedCity={selectedCity} />
          </div>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="days-select"
          >
            <option value="" disabled hidden>Broj dana</option>
            <option value={1}>1 dan</option>
            <option value={2}>2 dana</option>
            <option value={3}>3 dana</option>
            <option value={4}>4 dana</option>
            <option value={5}>5 dana</option>
          </select>
          <button
            type="submit"
            disabled={loading || !selectedCity}
            className="search-button"
          >
            <span className="search-button-icon">
              {loading ? <Spinner size="small" /> : '🔍'}
            </span>
            <span className="search-button-text">
              {loading ? 'Pretraživanje...' : 'Pretraži prognozu'}
            </span>
          </button>
        </div>
        {error && <div className="search-error">{error}</div>}
        {currentWeather && (() => {
          const backgroundImage = getBackgroundImage(currentWeather.description, currentWeather.icon);
          const displayStyle = createBackgroundStyle(backgroundImage);

          return (
            <div className="current-temperature-display" style={displayStyle}>
              <div className="current-temp-main">
                <span className="temp-value">{Math.round(currentWeather.temp)}°C</span>
              </div>
              <div className="temp-feels-like">Osjećaj: {Math.round(currentWeather.feels_like)}°C</div>
              <div className="current-temp-time">{currentTime}</div>
              <div className="temp-description">{currentWeather.description}</div>
              <div className="current-temp-location">
                📍 {selectedCity?.name}{selectedCity?.country ? `, ${selectedCity.country}` : currentWeather?.country ? `, ${currentWeather.country}` : ''}
              </div>
              <div className="current-temp-weather-details">
                <div className="weather-detail-item">
                  <span className="weather-detail-label">Vlažnost:</span>
                  <span className="weather-detail-value">{currentWeather.humidity}%</span>
                </div>
                <div className="weather-detail-item">
                  <span className="weather-detail-label">Tlak:</span>
                  <span className="weather-detail-value">{currentWeather.pressure} hPa</span>
                </div>
                <div className="weather-detail-item">
                  <span className="weather-detail-label">Vjetar:</span>
                  <span className="weather-detail-value">{currentWeather.wind_speed} m/s</span>
                </div>
              </div>
            </div>
          );
        })()}
      </form>
    </div>
  );
};

export default WeatherSearch;
