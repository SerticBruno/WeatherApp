import { useMemo } from 'react';
import type { ForecastItem } from '../../services/weatherService';
import { formatDateGrid, formatDateToYYYYMMDD } from '../../utils/dateUtils';
import { getTimeOfDay } from '../../utils/weatherUtils';
import './WeatherGrid.css';

type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

interface WeatherGridProps {
  data: ForecastItem[];
  filteredData?: ForecastItem[];
  selectedTimePeriods?: TimePeriod[];
  selectedDays?: string[];
}

// Vremena koja ćemo prikazati u grid-u
const ALL_TIME_SLOTS = ['01:00', '04:00', '07:00', '10:00', '13:00', '16:00', '19:00', '22:00'];

// Helper funkcija za dobivanje sata iz vremenskog stringa (npr. "01:00" -> 1)
const getHourFromTimeSlot = (timeSlot: string): number => {
  return parseInt(timeSlot.split(':')[0], 10);
};

const WeatherGrid = ({ data, filteredData, selectedTimePeriods = [], selectedDays = [] }: WeatherGridProps) => {
  // Use browser's local time (no timezone conversion)
  const now = new Date();
  
  // Get current hour and date in browser's local time
  const currentHour = now.getHours();
  const currentDate = formatDateToYYYYMMDD(now); // YYYY-MM-DD format in browser's local time

  // Pronađi najbliže vrijeme u ALL_TIME_SLOTS za trenutni sat (bez obzira na filter)
  const getCurrentTimeSlot = (): string | null => {
    let closest: string | null = null;
    let minDiff = Infinity;

    ALL_TIME_SLOTS.forEach(slot => {
      const slotHour = getHourFromTimeSlot(slot);
      const diff = Math.abs(slotHour - currentHour);
      if (diff < minDiff) {
        minDiff = diff;
        closest = slot;
      }
    });

    // Ako je razlika manja ili jednaka 2 sata, smatraj da je to trenutni slot
    return minDiff <= 2 ? closest : null;
  };

  const currentTimeSlot = getCurrentTimeSlot();

  // Provjeri da li slot odgovara odabranom vremenskom periodu
  const isSlotVisible = (slot: string): boolean => {
    if (selectedTimePeriods.length === 0) {
      return true;
    }
    const slotHour = getHourFromTimeSlot(slot);
    const slotTimeOfDay = getTimeOfDay(slotHour);
    return slotTimeOfDay !== null && selectedTimePeriods.includes(slotTimeOfDay);
  };


  // Provjeri je li datum danas (u city's timezone)
  const isToday = (dateString: string): boolean => {
    return dateString === currentDate;
  };

  if (!data || data.length === 0) {
    return (
      <div className="weather-grid-empty">
        <p>Nema podataka za prikaz. Pretražite grad da biste vidjeli prognozu.</p>
      </div>
    );
  }

  // Provjeri da li treba filtrirati podatke za današnji dan ako je odabran vremenski period koji je već prošao
  const shouldShowData = useMemo(() => {
    // Ako je odabran današnji dan i odabran vremenski period
    if (selectedDays.includes(currentDate) && selectedTimePeriods.length > 0) {
      // Provjeri da li je bilo koji od odabranih perioda već prošao
      const anyPeriodPassed = selectedTimePeriods.some(period => {
        // Redoslijed perioda: night (0-6), morning (6-12), afternoon (12-18), evening (18-24)
        const periodOrder = { night: 0, morning: 1, afternoon: 2, evening: 3 };
        const currentTimeOfDay = getTimeOfDay(currentHour);
        if (!currentTimeOfDay) return false;
        const currentOrder = periodOrder[currentTimeOfDay];
        const periodOrderValue = periodOrder[period];
        // Period je prošao ako je njegov redoslijed manji od trenutnog
        return periodOrderValue < currentOrder;
      });

      if (anyPeriodPassed) {
        // Provjeri da li filteredData sadrži podatke za današnji dan
        // filteredData već sadrži filtrirane podatke (po vremenskom periodu)
        const hasTodayInFiltered = filteredData && filteredData.some(item => item.date === currentDate);
        
        // Ako nema podataka za današnji dan u filteredData
        if (!hasTodayInFiltered) {
          // Ako je odabran samo današnji dan, ne prikazuj ništa
          if (selectedDays.length === 1 && selectedDays[0] === currentDate) {
            return false;
          }
          // Ako su odabrani i drugi dani, prikaži ostale (datesToShow će automatski isključiti današnji dan)
          return true;
        }
      }
    }
    return true;
  }, [filteredData, selectedDays, selectedTimePeriods, currentDate, currentHour]);

  // Ako postoje filtrirani podaci, koristi samo datume iz filtriranih podataka
  // Inače koristi sve datume iz podataka
  const datesToShow = useMemo(() => {
    // Ako ne treba prikazati podatke (zbog prošlih perioda za današnji dan), vrati prazan array
    if (!shouldShowData) {
      return [];
    }

    if (filteredData && filteredData.length > 0) {
      // Koristi samo datume koji su u filtriranim podacima
      return [...new Set(filteredData.map(item => item.date))].sort(
        (a, b) => new Date(a).getTime() - new Date(b).getTime()
      );
    }
    // Ako nema filtriranih podataka, koristi sve datume
    return [...new Set(data.map(item => item.date))].sort(
      (a, b) => new Date(a).getTime() - new Date(b).getTime()
    );
  }, [data, filteredData, shouldShowData]);

  // Grupiraj podatke po danima (koristi originalne podatke za sve vremenske slotove)
  const groupedByDate = new Map<string, ForecastItem[]>();
  data.forEach(item => {
    // Dodaj samo ako je datum u datesToShow
    if (datesToShow.includes(item.date)) {
      if (!groupedByDate.has(item.date)) {
        groupedByDate.set(item.date, []);
      }
      groupedByDate.get(item.date)!.push(item);
    }
  });

  // Sortiraj datume (koristi datesToShow)
  const sortedDates = datesToShow;

  // Funkcija za pronalaženje podatka za određeno vrijeme u danu
  const findDataForHour = (dayItems: ForecastItem[], targetHour: number): ForecastItem | null => {
    if (dayItems.length === 0) return null;
    
    // Pronađi najbliži podatak za targetHour
    let closest: ForecastItem | null = null;
    let minDiff = Infinity;

    dayItems.forEach(item => {
      const diff = Math.abs(item.hour - targetHour);
      if (diff < minDiff) {
        minDiff = diff;
        closest = item;
      }
    });

    // Prikaži podatak ako je razlika manja ili jednaka 2 sata
    // (npr. za 1:00 prikaži podatke za 0:00, 1:00, 2:00 ili 3:00)
    return minDiff <= 2 ? closest : null;
  };

  return (
    <div className="weather-grid">
      <div className="grid-container">
        <div className="grid-header">
          <div className="grid-cell grid-cell-day"></div>
          {ALL_TIME_SLOTS.map(timeSlot => {
            const isVisible = isSlotVisible(timeSlot);
            const isCurrentHour = isVisible && currentTimeSlot === timeSlot;
            return (
              <div 
                key={timeSlot} 
                className={`grid-cell grid-cell-time ${isCurrentHour ? 'current-time' : ''} ${!isVisible ? 'hidden-slot' : ''}`}
              >
                {timeSlot}
              </div>
            );
          })}
        </div>
        {sortedDates.map(date => {
          const dayItems = groupedByDate.get(date) || [];
          const { dayName, dateStr } = formatDateGrid(date);
          const isCurrentDay = isToday(date);
          
          return (
            <div key={date} className={`grid-row ${isCurrentDay ? 'current-day' : ''}`}>
              <div className="grid-cell grid-cell-day">
                <div className="day-name">{dayName}</div>
                <div className="day-date">{dateStr}</div>
              </div>
              {ALL_TIME_SLOTS.map(timeSlot => {
                const hour = getHourFromTimeSlot(timeSlot);
                const item = findDataForHour(dayItems, hour);
                const isVisible = isSlotVisible(timeSlot);
                const isCurrentHour = isVisible && currentTimeSlot === timeSlot && isCurrentDay;
                // Provjeri je li vrijeme prošlo (samo za danas, ako je sat manji od trenutnog)
                const isPastTime = isCurrentDay && hour < currentHour;
                return (
                  <div 
                    key={timeSlot} 
                    className={`grid-cell grid-cell-weather ${isCurrentHour ? 'current-time-cell' : ''} ${isPastTime ? 'past-time' : ''} ${!isVisible ? 'hidden-slot' : ''}`}
                  >
                    {isVisible && item ? (
                      <div className="weather-cell-content">
                        <div className="weather-icon-wrapper">
                          {item.icon && (
                            <img 
                              src={`https://openweathermap.org/img/wn/${item.icon}@2x.png`}
                              alt={item.description}
                              className="weather-icon"
                            />
                          )}
                        </div>
                        <div className="temperature">{Math.round(item.temp)} °C</div>
                      </div>
                    ) : isVisible ? (
                      <div className="weather-cell-empty"></div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default WeatherGrid;

