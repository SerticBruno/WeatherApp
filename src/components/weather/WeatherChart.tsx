import { useMemo, memo } from 'react';
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { ForecastItem } from '../../services/weatherService';
import { formatDateChart, formatUTCDateToYYYYMMDD, getCityLocalTime } from '../../utils/dateUtils';
import { getTimeOfDay } from '../../utils/weatherUtils';
import './WeatherChart.css';

type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

interface WeatherChartProps {
  filteredData: ForecastItem[];
  originalData: ForecastItem[];
  selectedTimePeriods?: TimePeriod[];
  selectedDays?: string[];
}

const WeatherChart = ({ filteredData, originalData, selectedTimePeriods = [], selectedDays = [] }: WeatherChartProps) => {

  // Provjeri da li treba filtrirati podatke za današnji dan ako je odabran vremenski period koji je već prošao
  const filteredDataForChart = useMemo(() => {
    if (!filteredData || filteredData.length === 0) {
      return [];
    }

    // Get timezone offset from forecast data (first item should have it)
    const timezoneOffset = originalData.length > 0 && originalData[0].timezoneOffset !== undefined 
      ? originalData[0].timezoneOffset 
      : undefined; // Fallback to undefined if not available
    
    // Calculate current time in city's timezone
    const cityLocalTime = getCityLocalTime(timezoneOffset);
    
    // Get current hour and date in city's local time
    const currentHour = cityLocalTime.getUTCHours();
    const currentDate = formatUTCDateToYYYYMMDD(cityLocalTime); // YYYY-MM-DD format in city's timezone
    
    const currentTimeOfDay = getTimeOfDay(currentHour);

    // Ako je odabran današnji dan i odabran vremenski period
    if (selectedDays.includes(currentDate) && selectedTimePeriods.length > 0 && currentTimeOfDay) {
      // Provjeri da li je bilo koji od odabranih perioda već prošao
      const anyPeriodPassed = selectedTimePeriods.some(period => {
        // Redoslijed perioda: night (0-6), morning (6-12), afternoon (12-18), evening (18-24)
        const periodOrder = { night: 0, morning: 1, afternoon: 2, evening: 3 };
        const currentOrder = periodOrder[currentTimeOfDay];
        const periodOrderValue = periodOrder[period];
        // Period je prošao ako je njegov redoslijed manji od trenutnog
        return periodOrderValue < currentOrder;
      });

      if (anyPeriodPassed) {
        // Provjeri da li filteredData sadrži podatke za današnji dan
        // filteredData već sadrži filtrirane podatke (po vremenskom periodu)
        const hasTodayInFiltered = filteredData.some(item => item.date === currentDate);
        
        // Ako nema podataka za današnji dan u filteredData
        if (!hasTodayInFiltered) {
          // Ako je odabran samo današnji dan, ne prikazuj ništa
          if (selectedDays.length === 1 && selectedDays[0] === currentDate) {
            return [];
          }
          // Ako su odabrani i drugi dani, ukloni samo današnji dan i prikaži ostale
          return filteredData.filter(item => item.date !== currentDate);
        }
      }
    }

    return filteredData;
  }, [filteredData, selectedDays, selectedTimePeriods, originalData]);

  // Izračunaj min/max temperature za svaki dan iz filtriranih podataka
  // VAŽNO: Svi hooks moraju biti pozvani prije bilo kojeg early returna
  const chartData = useMemo(() => {
    if (!filteredDataForChart || filteredDataForChart.length === 0) {
      return [];
    }

    // Grupiraj filtrirane podatke po datumu za izračun min/max
    // Ako je odabran vremenski period, koristi samo podatke iz tog perioda
    const dataByDate = new Map<string, ForecastItem[]>();
    
    if (originalData && originalData.length > 0) {
      originalData.forEach(item => {
        // Ako su odabrani dani, filtriraj samo te dane
        if (selectedDays.length > 0 && !selectedDays.includes(item.date)) {
          return; // Preskoči ako dan nije odabran
        }
        
        // Ako je odabran vremenski period, filtriraj samo te podatke
        if (selectedTimePeriods.length > 0) {
          const itemTimeOfDay = getTimeOfDay(item.hour);
          if (itemTimeOfDay === null || !selectedTimePeriods.includes(itemTimeOfDay)) {
            return; // Preskoči ako ne odgovara odabranom periodu
          }
        }
        
        if (!dataByDate.has(item.date)) {
          dataByDate.set(item.date, []);
        }
        dataByDate.get(item.date)!.push(item);
      });
    }

    return filteredDataForChart.map((item) => {
      // Koristi filtrirane podatke za taj dan (već filtrirani po vremenskom periodu ako je odabran)
      const dayItems = dataByDate.get(item.date) || [];
      
      // Ako ima podataka za taj dan, izračunaj min/max samo iz tih podataka
      // Ako nema podataka (što ne bi trebalo), koristi temperaturu iz item-a
      let minTemp = item.temp;
      let maxTemp = item.temp;
      let precipitation = item.precipitation || 0;
      
      if (dayItems.length > 0) {
        // Koristi samo podatke koji odgovaraju filterima
        minTemp = Math.min(...dayItems.map(i => i.temp));
        maxTemp = Math.max(...dayItems.map(i => i.temp));
        // Za oborine, uzmi maksimalnu vrijednost ili sumu iz svih podataka za taj dan
        const precipitations = dayItems
          .map(i => i.precipitation || 0)
          .filter(p => p > 0);
        if (precipitations.length > 0) {
          // Koristi maksimalnu vrijednost oborina za taj dan (ili možemo sumu)
          precipitation = Math.max(...precipitations);
        }
      } else {
        // Ako nema podataka u dayItems, koristi samo trenutni item
        minTemp = item.temp;
        maxTemp = item.temp;
        precipitation = item.precipitation || 0;
      }
      
      return {
        datum: formatDateChart(item.date),
        temperatura: Math.round(item.temp),
        min: Math.round(minTemp),
        max: Math.round(maxTemp),
        oborine: Math.round(precipitation * 10) / 10, // Round to 1 decimal
        vlažnost: item.humidity,
        vjetar: item.wind_speed,
      };
    });
  }, [filteredDataForChart, originalData, selectedTimePeriods, selectedDays]);

  // Provjeri empty state NAKON što su svi hooks pozvani
  if (!filteredDataForChart || filteredDataForChart.length === 0 || !chartData || chartData.length === 0) {
    return (
      <div className="weather-chart-empty">
        <p>Nema podataka za prikaz grafa.</p>
      </div>
    );
  }

  return (
    <div className="weather-chart">
      <h3>Grafički prikaz prognoze</h3>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={400}>
          <ComposedChart 
            data={chartData} 
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="datum" />
            <YAxis 
              yAxisId="left"
              label={{ value: 'Temperatura (°C)', angle: -90, position: 'insideLeft' }} 
            />
            <YAxis 
              yAxisId="right"
              orientation="right"
              label={{ value: 'Oborine (mm)', angle: 90, position: 'insideRight' }}
              domain={[0, 'dataMax + 1']}
              allowDecimals={true}
            />
            <Tooltip />
            <Legend />
            <Bar
              yAxisId="right"
              dataKey="oborine"
              fill="#4a90e2"
              name="Oborine"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="min"
              stroke="#90caf9"
              strokeWidth={2}
              name="Min temperatura"
              dot={{ r: 4 }}
              isAnimationActive={false}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="max"
              stroke="#ff9800"
              strokeWidth={2}
              name="Max temperatura"
              dot={{ r: 4 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default memo(WeatherChart);

