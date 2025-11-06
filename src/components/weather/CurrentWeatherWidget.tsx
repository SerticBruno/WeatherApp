import { useState, useEffect, useCallback, useRef, type ReactElement } from 'react';
import weatherService from '../../services/weatherService';
import type { CurrentWeather } from '../../services/weatherService';
import {
  WiDaySunny,
  WiNightClear,
  WiDayCloudy,
  WiNightAltCloudy,
  WiCloudy,
  WiRain,
  WiDayRain,
  WiNightAltRain,
  WiThunderstorm,
  WiSnow,
  WiDayHaze,
  WiNightFog,
} from 'react-icons/wi';
import { FaSyncAlt } from 'react-icons/fa';
import CurrentWeatherWidgetSkeleton from './CurrentWeatherWidgetSkeleton';
import { getBackgroundImage, createBackgroundStyle } from '../../utils/weatherUtils';
import { formatCityTime } from '../../utils/dateUtils';
import './CurrentWeatherWidget.css';

// Funkcija za mapiranje OpenWeatherMap ikona na react-icons
const getWeatherIcon = (iconCode: string): ReactElement | null => {
  if (!iconCode) return null;
  
  // Ukloni @2x i slične sufixe
  let code = iconCode.split('@')[0];
  
  // OpenWeatherMap ikone: https://openweathermap.org/weather-conditions
  const iconMap: { [key: string]: ReactElement } = {
    // OpenWeatherMap kodovi
    '01d': <WiDaySunny />,           // Clear sky day
    '01n': <WiNightClear />,         // Clear sky night
    '02d': <WiDayCloudy />,          // Few clouds day
    '02n': <WiNightAltCloudy />,     // Few clouds night
    '03d': <WiCloudy />,             // Scattered clouds
    '03n': <WiCloudy />,             // Scattered clouds
    '04d': <WiCloudy />,             // Broken clouds
    '04n': <WiCloudy />,             // Broken clouds
    '09d': <WiRain />,               // Shower rain
    '09n': <WiRain />,               // Shower rain
    '10d': <WiDayRain />,            // Rain day
    '10n': <WiNightAltRain />,       // Rain night
    '11d': <WiThunderstorm />,       // Thunderstorm
    '11n': <WiThunderstorm />,       // Thunderstorm
    '13d': <WiSnow />,               // Snow
    '13n': <WiSnow />,               // Snow
    '50d': <WiDayHaze />,            // Mist day
    '50n': <WiNightFog />,           // Mist night
    // Mock format podaci (fallback)
    'clear_icon': <WiDaySunny />,
    'clouds_icon': <WiCloudy />,
    'rain_icon': <WiRain />,
    'drizzle_icon': <WiDayRain />,
  };

  return iconMap[code] || <WiDaySunny />; // Default ikona
};

const CurrentWeatherWidget = () => {
  const [weather, setWeather] = useState<CurrentWeather | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [coordinates, setCoordinates] = useState<{ lat: number; lon: number } | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [shouldFadeIn, setShouldFadeIn] = useState(false);
  const isFirstLoadRef = useRef(true);

  const getLocation = useCallback(async () => {
    if (navigator.geolocation) {
      setLoading(true);
      setError('');
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            // Get coordinates from browser
            const coords = {
              lat: position.coords.latitude,
              lon: position.coords.longitude,
            };
            
            // Store coordinates to use for weather API call (more reliable than city name)
            setCoordinates(coords);
          } catch (err) {
            setError('Nemoguće dohvatiti informacije o lokaciji.');
            setLoading(false);
          }
        },
        (err) => {
          const errorMessage = err.code === 1 
            ? 'Pristup lokaciji je odbijen. Za prikaz lokalnog vremena molimo omogućite pristup lokaciji u postavkama preglednika.'
            : 'Nemoguće dohvatiti lokaciju. Molimo provjerite postavke lokacije.';
          setError(errorMessage);
          setLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000, // Cache lokaciju 1 minutu
        }
      );
    } else {
      setError('Geolocation nije podržan u vašem pregledniku.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Dohvaćanje trenutne lokacije pri mount-u
    getLocation();
  }, [getLocation]);

  const fetchWeather = useCallback(async () => {
    if (!coordinates) return;

    setLoading(true);
    setError('');

    try {
      // Use coordinates directly for more reliable API calls
      const data = await weatherService.getCurrentWeatherByCoordinates(coordinates.lat, coordinates.lon);
      setWeather(data);
      // Trigger fade-in animation only when weather data is first loaded
      if (isFirstLoadRef.current) {
        setShouldFadeIn(true);
        isFirstLoadRef.current = false;
      }
    } catch (err: any) {
      let errorMsg = 'Nemoguće dohvatiti vremenske podatke.';
      
      if (err.response?.status === 401) {
        errorMsg = 'Nevažeći OpenWeather API ključ. Molimo provjerite konfiguraciju API ključa.';
      } else if (err.response?.data?.message) {
        errorMsg = err.response.data.message;
      } else if (err.message) {
        errorMsg = err.message;
      }
      
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [coordinates]);

  useEffect(() => {
    if (coordinates) {
      fetchWeather();
    }
  }, [coordinates, fetchWeather]);

  // Update current time every second
  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(formatCityTime(weather?.timezoneOffset));
    };

    updateTime(); // Initial update
    const interval = setInterval(updateTime, 1000); // Update every second

    return () => clearInterval(interval);
  }, [weather?.timezoneOffset]);

  const handleRetry = useCallback(() => {
    getLocation();
  }, [getLocation]);

  if (loading && !weather) {
    return <CurrentWeatherWidgetSkeleton />;
  }

  if (error) {
    return (
      <div className="weather-widget">
        <div className="widget-error">{error}</div>
        <button onClick={handleRetry} className="retry-button">Pokušaj ponovno</button>
      </div>
    );
  }

  if (!weather) {
    return null;
  }

  const backgroundImage = getBackgroundImage(weather.description, weather.icon);
  const backgroundStyle = createBackgroundStyle(backgroundImage);

  return (
    <div className="weather-widget">
      {backgroundImage && (
        <div 
          className={`widget-background ${shouldFadeIn ? 'fade-in-bg' : ''}`}
          style={backgroundStyle}
        />
      )}
      <div className="widget-content-wrapper">
        <div className="widget-header">
        <h3>{getWeatherIcon(weather.icon)} Trenutno vrijeme</h3>
        <button 
          onClick={fetchWeather} 
          className={`refresh-button ${loading ? 'spinning' : ''}`} 
          title="Osvježi podatke"
          disabled={loading}
        >
          <FaSyncAlt />
        </button>
      </div>
      <div className="widget-content">
        <div className="widget-main">
          <div className="temperature-section">
            <div className="temperature">{Math.round(weather.temp)}°C</div>
            <div className="feels-like">Osjećaj: {Math.round(weather.feels_like)}°C</div>
            <div className="current-time">{currentTime}</div>
          </div>
        </div>
        <div className="weather-description">{weather.description}</div>
        <div className="widget-location">
          📍 {weather.city && !weather.city.includes('Lat:') 
            ? `${weather.city}${weather.country ? `, ${weather.country}` : ''}`
            : 'Trenutna lokacija'}
        </div>
        <div className="widget-details">
          <div className="detail-item">
            <span className="detail-label">Vlažnost:</span>
            <span className="detail-value">{weather.humidity}%</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Tlak:</span>
            <span className="detail-value">{weather.pressure} hPa</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Vjetar:</span>
            <span className="detail-value">{weather.wind_speed} m/s</span>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

export default CurrentWeatherWidget;

