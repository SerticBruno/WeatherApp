import { useState, useEffect, useMemo, useRef } from 'react';
import type { ForecastItem } from '../../services/weatherService';
import { formatDateForDisplay } from '../../utils/dateUtils';
import { getTimeOfDay } from '../../utils/weatherUtils';
import './WeatherFilters.css';

type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

interface FilterInfo {
  selectedTimePeriods: TimePeriod[];
  selectedDays: string[];
}

interface WeatherFiltersProps {
  data: ForecastItem[];
  onFilteredData: (data: ForecastItem[], filterInfo: FilterInfo) => void;
  selectedCity: string;
}

const WeatherFilters = ({ data, onFilteredData }: WeatherFiltersProps) => {
  // Filter 1: Vremenski period (multiple selection - jutro/popodne/večer/noć)
  const [selectedTimePeriods, setSelectedTimePeriods] = useState<TimePeriod[]>([]);
  
  // Filter 2: Dan (multiple selection - može biti prazno ili jedan ili više datuma)
  const [selectedDays, setSelectedDays] = useState<string[]>([]);

  // Sortiraj datume za filtriranje - svi dani iz podataka
  const sortedDates = useMemo(() => {
    return [...new Set(data.map(item => item.date))].sort(
      (a, b) => new Date(a).getTime() - new Date(b).getTime()
    );
  }, [data]);



  // Filtriranje podataka - koristi useMemo za optimizaciju
  const filteredData = useMemo(() => {
    let filtered = [...data];

    // Filter 1: Dan (multiple selection)
    if (selectedDays.length > 0) {
      filtered = filtered.filter(item => selectedDays.includes(item.date));
    }

    // Filter 2: Vremenski period (multiple selection - jutro/popodne/večer/noć) - filtrirati prema satu u danu
    if (selectedTimePeriods.length > 0) {
      filtered = filtered.filter(item => {
        const itemTimeOfDay = getTimeOfDay(item.hour);
        return itemTimeOfDay !== null && selectedTimePeriods.includes(itemTimeOfDay);
      });
    }

    // Grupisati po danu i odabrati jedan podatak po danu za odabrano vrijeme
    // Prikazati samo dane koji imaju podatke koji odgovaraju filterima
    const groupedByDate = new Map<string, ForecastItem[]>();
    
    filtered.forEach(item => {
      if (!groupedByDate.has(item.date)) {
        groupedByDate.set(item.date, []);
      }
      groupedByDate.get(item.date)!.push(item);
    });

    // Za svaki dan koji ima podatke nakon filtriranja, odaberi najbolji podatak
    // Ako su odabrani specifični dani, prikaži samo te dane
    const datesToProcess = selectedDays.length > 0 
      ? selectedDays.sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
      : sortedDates;
    
    const result: ForecastItem[] = [];
    datesToProcess.forEach(date => {
      const dayItems = groupedByDate.get(date) || [];
      
      // Preskoči dane koji nemaju podatke koji odgovaraju filterima
      if (dayItems.length === 0) {
        return;
      }

      let selectedItem: ForecastItem;
      
      if (selectedTimePeriods.length === 0) {
        // Ako nema filtera za vrijeme, uzmi najbliži podatak oko podneva (12h)
        selectedItem = dayItems.reduce((closest, current) => {
          const closestDiff = Math.abs(closest.hour - 12);
          const currentDiff = Math.abs(current.hour - 12);
          return currentDiff < closestDiff ? current : closest;
        });
      } else {
        // Ako je odabrano vrijeme dana, uzmi podatak koji najbolje odgovara odabranom periodu
        // VAŽNO: Uzmi samo podatke koji STVARNO odgovaraju odabranom periodu
        const matchingItems = dayItems.filter(item => {
          const itemTimeOfDay = getTimeOfDay(item.hour);
          return itemTimeOfDay !== null && selectedTimePeriods.includes(itemTimeOfDay);
        });
        
        // Ako nema podataka koji odgovaraju filterima, preskoči taj dan
        if (matchingItems.length === 0) {
          return;
        }
        
        // Ako ima podataka koji odgovaraju, uzmi najbolji
        const targetHours = selectedTimePeriods.map(period => 
          period === 'night' ? 3 : 
          period === 'morning' ? 9 : 
          period === 'afternoon' ? 15 : 21
        );
        
        // Pronađi najbliži podatak koji odgovara odabranom periodu
        selectedItem = matchingItems.reduce((closest, current) => {
          const firstTargetHour = targetHours[0];
          const closestDiff = Math.abs(closest.hour - firstTargetHour);
          const currentDiff = Math.abs(current.hour - firstTargetHour);
          return currentDiff < closestDiff ? current : closest;
        });
      }
      
      result.push(selectedItem);
    });

    // Sortiraj po datumu
    result.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return result;
  }, [selectedDays, selectedTimePeriods, data, sortedDates]);

  // Ažuriraj parent komponentu kada se filtrirani podaci promijene
  useEffect(() => {
    onFilteredData(filteredData, {
      selectedTimePeriods,
      selectedDays,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredData, selectedTimePeriods, selectedDays]);

  const handleResetFilters = () => {
    setSelectedDays([]);
    setSelectedTimePeriods([]);
  };

  const [daysDropdownOpen, setDaysDropdownOpen] = useState(false);
  const [timePeriodDropdownOpen, setTimePeriodDropdownOpen] = useState(false);
  const daysDropdownRef = useRef<HTMLDivElement>(null);
  const timePeriodDropdownRef = useRef<HTMLDivElement>(null);

  // Zatvori dropdown kada klikneš van njega
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (daysDropdownRef.current && !daysDropdownRef.current.contains(event.target as Node)) {
        setDaysDropdownOpen(false);
      }
      if (timePeriodDropdownRef.current && !timePeriodDropdownRef.current.contains(event.target as Node)) {
        setTimePeriodDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleDayToggle = (date: string) => {
    setSelectedDays(prev => {
      if (prev.includes(date)) {
        return prev.filter(d => d !== date);
      } else {
        return [...prev, date];
      }
    });
  };

  const handleTimePeriodToggle = (period: TimePeriod) => {
    setSelectedTimePeriods(prev => {
      if (prev.includes(period)) {
        return prev.filter(p => p !== period);
      } else {
        return [...prev, period];
      }
    });
  };

  const timePeriodOptions: { value: TimePeriod; label: string }[] = [
    { value: 'night', label: 'Noć (0-6h)' },
    { value: 'morning', label: 'Ujutro (6-12h)' },
    { value: 'afternoon', label: 'Poslijepodne (12-18h)' },
    { value: 'evening', label: 'Navečer (18-24h)' },
  ];

  const getDaysDisplayText = () => {
    if (selectedDays.length === 0) return 'Svi dani';
    if (selectedDays.length === 1) return formatDateForDisplay(selectedDays[0]);
    return `${selectedDays.length} dana odabrano`;
  };

  const getTimePeriodDisplayText = () => {
    if (selectedTimePeriods.length === 0) return 'Svi periodi';
    if (selectedTimePeriods.length === 1) {
      const option = timePeriodOptions.find(o => o.value === selectedTimePeriods[0]);
      return option ? option.label : 'Odabrano';
    }
    return `${selectedTimePeriods.length} perioda odabrano`;
  };

  if (!data || data.length === 0) {
    return null;
  }

  return (
    <div className="weather-filters">
      <div className="filters-header">
        <h3>Filtriraj podatke</h3>
        <button onClick={handleResetFilters} className="reset-filters-button">
          Resetiraj sve filtere
        </button>
      </div>
      <div className="filters-container">
        {/* Filter 1: Dan (Multiple Selection Dropdown) */}
        <div className="filter-group">
          <label htmlFor="selected-days">Dani:</label>
          <div className="custom-dropdown" ref={daysDropdownRef}>
            <button
              type="button"
              className="dropdown-trigger"
              onClick={() => setDaysDropdownOpen(!daysDropdownOpen)}
              aria-haspopup="true"
              aria-expanded={daysDropdownOpen}
            >
              <span className="dropdown-trigger-text">{getDaysDisplayText()}</span>
              <span className="dropdown-arrow">{daysDropdownOpen ? '▲' : '▼'}</span>
            </button>
            {daysDropdownOpen && (
              <div className="dropdown-menu">
                <div className="dropdown-options">
                  {sortedDates.map((date) => (
                    <label key={date} className="dropdown-option">
                      <input
                        type="checkbox"
                        checked={selectedDays.includes(date)}
                        onChange={() => handleDayToggle(date)}
                        className="dropdown-checkbox"
                      />
                      <span>{formatDateForDisplay(date)}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Filter 2: Vremenski period (Multiple Selection Dropdown) */}
        <div className="filter-group">
          <label htmlFor="time-period">Vremenski period:</label>
          <div className="custom-dropdown" ref={timePeriodDropdownRef}>
            <button
              type="button"
              className="dropdown-trigger"
              onClick={() => setTimePeriodDropdownOpen(!timePeriodDropdownOpen)}
              aria-haspopup="true"
              aria-expanded={timePeriodDropdownOpen}
            >
              <span className="dropdown-trigger-text">{getTimePeriodDisplayText()}</span>
              <span className="dropdown-arrow">{timePeriodDropdownOpen ? '▲' : '▼'}</span>
            </button>
            {timePeriodDropdownOpen && (
              <div className="dropdown-menu">
                <div className="dropdown-options">
                  {timePeriodOptions.map((option) => (
                    <label key={option.value} className="dropdown-option">
                      <input
                        type="checkbox"
                        checked={selectedTimePeriods.includes(option.value)}
                        onChange={() => handleTimePeriodToggle(option.value)}
                        className="dropdown-checkbox"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Prikaži broj filtriranih rezultata */}
      <div className="filter-results-info">
        Prikazano: <strong>{filteredData.length}</strong> {filteredData.length === 1 ? 'rezultat' : 'rezultata'}
        {selectedDays.length > 0 && (
          <span> za <strong>{selectedDays.length} {selectedDays.length === 1 ? 'dan' : 'dana'}</strong></span>
        )}
        {selectedTimePeriods.length > 0 && (
          <span> u periodu: <strong>
            {selectedTimePeriods.map(period => 
              period === 'night' ? 'Noć' : 
              period === 'morning' ? 'Ujutro' : 
              period === 'afternoon' ? 'Poslijepodne' : 'Navečer'
            ).join(', ')}
          </strong></span>
        )}
      </div>
    </div>
  );
};

export default WeatherFilters;

