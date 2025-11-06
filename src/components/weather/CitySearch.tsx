import { useState, useEffect, useRef } from 'react';
import { weatherService } from '../../services/weatherService';
import type { City } from '../../services/weatherService';
import './CitySearch.css';

interface CitySearchProps {
  onCitySelect: (city: City) => void;
  selectedCity: City | null;
}

const CitySearch = ({ onCitySelect, selectedCity }: CitySearchProps) => {
  const [query, setQuery] = useState('');
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timeoutRef = useRef<number | null>(null);
  const isSelectingCityRef = useRef(false);

  useEffect(() => {
    if (selectedCity) {
      // Set flag to prevent search when updating from props
      isSelectingCityRef.current = true;
      setQuery(`${selectedCity.name}, ${selectedCity.state || selectedCity.country}`);
    }
  }, [selectedCity]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    // Use click in bubble phase so it fires after item onClick handlers
    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    // Skip search if we're in the process of selecting a city
    if (isSelectingCityRef.current) {
      isSelectingCityRef.current = false;
      return;
    }

    // Debounce pretrage
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (query.trim().length < 2) {
      setCities([]);
      setShowDropdown(false);
      return;
    }

    timeoutRef.current = window.setTimeout(async () => {
      setLoading(true);
      try {
        const results = await weatherService.searchCities(query);
        setCities(results);
        setShowDropdown(results.length > 0);
        setHighlightedIndex(-1);
      } catch (error) {
        console.error('Error searching cities:', error);
        setCities([]);
        setShowDropdown(false);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, [query]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setShowDropdown(true);
  };

  const handleCitySelect = (city: City, event?: React.MouseEvent) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    // Set flag to prevent search from running when we update query
    isSelectingCityRef.current = true;
    // Clear any pending search timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setShowDropdown(false);
    setCities([]);
    setQuery(`${city.name}, ${city.state || city.country}`);
    onCitySelect(city);
  };

  const handleInputFocus = () => {
    if (cities.length > 0) {
      setShowDropdown(true);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || cities.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < cities.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < cities.length) {
          handleCitySelect(cities[highlightedIndex], undefined);
        }
        break;
      case 'Escape':
        setShowDropdown(false);
        break;
    }
  };

  return (
    <div className="city-search" ref={searchRef}>
      <div className="city-search-input-wrapper">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          placeholder="Pretražite grad"
          className="city-search-input"
        />
        {loading && (
          <div className="city-search-loader">
            <div className="spinner"></div>
          </div>
        )}
        {query && !loading && (
          <button
            type="button"
            className="city-search-clear"
            onClick={() => {
              setQuery('');
              setCities([]);
              setShowDropdown(false);
            }}
            aria-label="Clear search"
          >
            ×
          </button>
        )}
      </div>

      {showDropdown && cities.length > 0 && (
        <div className="city-search-dropdown">
          {cities.map((city, index) => (
            <div
              key={`${city.name}-${city.country}-${city.lat}-${city.lon}`}
              className={`city-search-item ${
                index === highlightedIndex ? 'highlighted' : ''
              }`}
              onClick={(e) => handleCitySelect(city, e)}
              onMouseDown={(e) => {
                e.preventDefault(); // Prevent input blur before click
              }}
              onMouseEnter={() => setHighlightedIndex(index)}
            >
              <div className="city-search-item-main">
                <span className="city-search-item-name">{city.name}</span>
                <span className="city-search-item-location">
                  {city.state ? `${city.state}, ` : ''}
                  {city.country}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showDropdown && !loading && query.length >= 2 && cities.length === 0 && (
        <div className="city-search-dropdown">
          <div className="city-search-no-results">
            Nema rezultata za "{query}"
          </div>
        </div>
      )}
    </div>
  );
};

export default CitySearch;

