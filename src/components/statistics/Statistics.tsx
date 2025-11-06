import { useState, useEffect, useRef } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { weatherService } from '../../services/weatherService';
import type { WeatherSearch } from '../../services/weatherService';
import { translateCondition } from '../../utils/weatherUtils';
import { formatDateShort } from '../../utils/dateUtils';
import { isNetworkError, getErrorMessage } from '../../utils/errorUtils';
import './Statistics.css';

const TOP_CITIES_COUNT = 5;
const RECENT_SEARCHES_COUNT = 3;
const COLORS = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#43e97b'];

const Statistics = () => {
  const [topCities, setTopCities] = useState<{ city: string; count: number }[]>([]);
  const [recentSearches, setRecentSearches] = useState<WeatherSearch[]>([]);
  const [conditionDistribution, setConditionDistribution] = useState<{ condition: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const hasFetchedRef = useRef(false);

  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    setLoading(true);
    setError('');

    try {
      const [topCitiesData, recentSearchesData, conditionDistributionData] = await Promise.all([
        weatherService.getTopCities(TOP_CITIES_COUNT),
        weatherService.getRecentSearches(RECENT_SEARCHES_COUNT),
        weatherService.getWeatherDistribution(),
      ]);

      setTopCities(topCitiesData);
      setRecentSearches(recentSearchesData);
      const translatedDistribution = conditionDistributionData.map(item => ({
        ...item,
        condition: translateCondition(item.condition),
      }));
      setConditionDistribution(translatedDistribution);
    } catch (err: any) {
      if (isNetworkError(err)) {
        setTopCities([]);
        setRecentSearches([]);
        setConditionDistribution([]);
        setError('Backend nije dostupan. Statistike će biti dostupne kada backend bude pokrenut.');
      } else {
        setError(getErrorMessage(err, 'Nemoguće dohvatiti statistike.'));
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="statistics">
        <div className="stats-loading">Učitavanje statistika...</div>
      </div>
    );
  }

  if (error && topCities.length === 0 && recentSearches.length === 0 && conditionDistribution.length === 0) {
    return (
      <div className="statistics">
        <h2>Statistike</h2>
        <div className="stats-error">{error}</div>
      </div>
    );
  }

  return (
    <div className="statistics">
      <h2>Statistike pretraga</h2>

      <div className="stats-section">
        <h3>Top {TOP_CITIES_COUNT} najčešće pretraživana grada</h3>
        {topCities.length > 0 ? (
          <div className="top-cities">
            {topCities.map((city, index) => (
              <div key={`${city.city}-${city.count}`} className="city-item">
                <span className="city-rank">#{index + 1}</span>
                <span className="city-name">{city.city}</span>
                <span className="city-count">{city.count} pretraga</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="stats-empty">Nema podataka</div>
        )}
      </div>

      <div className="stats-section">
        <h3>Najnovije {RECENT_SEARCHES_COUNT} pretrage</h3>
        {recentSearches.length > 0 ? (
          <div className="recent-searches">
            {recentSearches.map((search) => (
              <div key={search.id} className="recent-item">
                <div className="recent-header">
                  <span className="recent-city">📍 {search.city}</span>
                  <span className="recent-date">
                    {formatDateShort(search.searchDate)}
                  </span>
                </div>
                <div className="recent-weather">
                  {search.weatherData[0] && (
                    <>
                      <span>{search.weatherData[0].description}</span>
                      <span className="recent-temp">
                        {Math.round(search.weatherData[0].temp)}°C
                      </span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="stats-empty">Nema podataka</div>
        )}
      </div>

      <div className="stats-section">
        <h3>Distribucija vremenskih uvjeta</h3>
        {conditionDistribution.length > 0 ? (
          <div className="charts-container">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={conditionDistribution}
                  dataKey="count"
                  nameKey="condition"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {conditionDistribution.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={conditionDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="condition" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#667eea" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="stats-empty">Nema podataka</div>
        )}
      </div>
    </div>
  );
};

export default Statistics;