import { useState, useCallback } from 'react';
import WeatherSearch from './weather/WeatherSearch';
import WeatherGrid from './weather/WeatherGrid';
import WeatherChart from './weather/WeatherChart';
import WeatherFilters from './weather/WeatherFilters';
import type { ForecastItem } from '../services/weatherService';
import { createFilteredData } from '../utils/weatherUtils';
import './Dashboard.css';

type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

interface FilterInfo {
  selectedTimePeriods: TimePeriod[];
  selectedDays: string[];
}

const Dashboard = () => {
  const [forecastData, setForecastData] = useState<ForecastItem[]>([]);
  const [filteredData, setFilteredData] = useState<ForecastItem[]>([]);
  const [filterInfo, setFilterInfo] = useState<FilterInfo>({ selectedTimePeriods: [], selectedDays: [] });
  const [selectedCity, setSelectedCity] = useState('');

  const handleForecastData = (data: ForecastItem[], city: string) => {
    setForecastData(data);
    const initialData = createFilteredData(data);
    setFilteredData(initialData);
    setFilterInfo({ selectedTimePeriods: [], selectedDays: [] });
    setSelectedCity(city);
  };

  const handleFilteredData = useCallback((data: ForecastItem[], info: FilterInfo) => {
    setFilteredData(data);
    setFilterInfo(info);
  }, []);

  return (
    <div className="dashboard">
      <WeatherSearch onForecastData={handleForecastData} />

      {forecastData.length > 0 && (
        <>
          <WeatherFilters
            data={forecastData}
            onFilteredData={handleFilteredData}
            selectedCity={selectedCity}
          />
          
          <WeatherGrid 
            data={forecastData} 
            filteredData={filteredData} 
            selectedTimePeriods={filterInfo.selectedTimePeriods}
            selectedDays={filterInfo.selectedDays}
          />
          <WeatherChart 
            filteredData={filteredData} 
            originalData={forecastData}
            selectedTimePeriods={filterInfo.selectedTimePeriods}
            selectedDays={filterInfo.selectedDays}
          />
        </>
      )}
    </div>
  );
};

export default Dashboard;