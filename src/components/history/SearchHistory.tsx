import { useState, useEffect, useRef } from 'react';
import { weatherService } from '../../services/weatherService';
import type { WeatherSearch, PaginatedResponse } from '../../services/weatherService';
import WeatherGrid from '../weather/WeatherGrid';
import WeatherChart from '../weather/WeatherChart';
import { formatDateWithTime } from '../../utils/dateUtils';
import { isNetworkError, getErrorMessage } from '../../utils/errorUtils';
import { createFilteredData } from '../../utils/weatherUtils';
import './SearchHistory.css';

const SearchHistory = () => {
  const [history, setHistory] = useState<WeatherSearch[]>([]);
  const [pagination, setPagination] = useState<PaginatedResponse<WeatherSearch> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const isFetchingRef = useRef(false);
  const lastFetchParamsRef = useRef<{ page: number; pageSize: number } | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    // Prevent duplicate calls with same parameters or if already fetching
    const paramsKey = `${currentPage}-${pageSize}`;
    const lastParamsKey = lastFetchParamsRef.current 
      ? `${lastFetchParamsRef.current.page}-${lastFetchParamsRef.current.pageSize}`
      : null;

    if (isFetchingRef.current || paramsKey === lastParamsKey) {
      return;
    }

    const fetchHistory = async () => {
      isFetchingRef.current = true;
      lastFetchParamsRef.current = { page: currentPage, pageSize };
      setLoading(true);
      setError('');

      try {
        const data = await weatherService.getSearchHistoryPaginated(currentPage, pageSize);
        
        // Only update state if component is still mounted and params haven't changed
        if (mountedRef.current && 
            lastFetchParamsRef.current?.page === currentPage && 
            lastFetchParamsRef.current?.pageSize === pageSize) {
          setHistory(data.items);
          setPagination(data);
        }
      } catch (err: any) {
        if (mountedRef.current && 
            lastFetchParamsRef.current?.page === currentPage && 
            lastFetchParamsRef.current?.pageSize === pageSize) {
          if (isNetworkError(err)) {
            // Mock data ako backend nije dostupan
            setHistory([]);
            setPagination(null);
            setError('Backend nije dostupan. Povijest pretraga će biti dostupna kada backend bude pokrenut.');
          } else {
            setError(getErrorMessage(err, 'Nemoguće dohvatiti povijest pretraga.'));
          }
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
        isFetchingRef.current = false;
      }
    };

    fetchHistory();
  }, [currentPage, pageSize]);


  if (loading) {
    return (
      <div className="search-history">
        <div className="history-loading">Učitavanje povijesti pretraga...</div>
      </div>
    );
  }

  if (error && history.length === 0) {
    return (
      <div className="search-history">
        <h2>Povijest pretraga</h2>
        <div className="history-error">{error}</div>
      </div>
    );
  }

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && pagination && newPage <= pagination.totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when changing page size
  };

  const toggleExpand = (itemId: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };


  const renderPagination = () => {
    if (!pagination || pagination.totalPages <= 1) return null;

    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(pagination.totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage < maxVisiblePages - 1) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return (
      <div className="pagination">
        <div className="pagination-info">
          <span>
            Prikaz {((currentPage - 1) * pageSize) + 1} - {Math.min(currentPage * pageSize, pagination.totalCount)} od {pagination.totalCount}
          </span>
          <select 
            value={pageSize} 
            onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            className="page-size-select"
          >
            <option value={5}>5 po stranici</option>
            <option value={10}>10 po stranici</option>
            <option value={20}>20 po stranici</option>
            <option value={50}>50 po stranici</option>
          </select>
        </div>
        <div className="pagination-controls">
          <button
            onClick={() => handlePageChange(1)}
            disabled={!pagination.hasPreviousPage}
            className="pagination-button"
          >
            «« Prva
          </button>
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={!pagination.hasPreviousPage}
            className="pagination-button"
          >
            « Prethodna
          </button>
          {startPage > 1 && (
            <>
              <button
                onClick={() => handlePageChange(1)}
                className="pagination-button"
              >
                1
              </button>
              {startPage > 2 && <span className="pagination-ellipsis">...</span>}
            </>
          )}
          {pages.map((page) => (
            <button
              key={page}
              onClick={() => handlePageChange(page)}
              className={`pagination-button ${page === currentPage ? 'active' : ''}`}
            >
              {page}
            </button>
          ))}
          {endPage < pagination.totalPages && (
            <>
              {endPage < pagination.totalPages - 1 && <span className="pagination-ellipsis">...</span>}
              <button
                onClick={() => handlePageChange(pagination.totalPages)}
                className="pagination-button"
              >
                {pagination.totalPages}
              </button>
            </>
          )}
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={!pagination.hasNextPage}
            className="pagination-button"
          >
            Sljedeća »
          </button>
          <button
            onClick={() => handlePageChange(pagination.totalPages)}
            disabled={!pagination.hasNextPage}
            className="pagination-button"
          >
            Posljednja »»
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="search-history">
      <h2>Povijest pretraga</h2>
      
      {history.length === 0 && !loading ? (
        <div className="history-empty">
          <p>Nemate prethodnih pretraga.</p>
        </div>
      ) : (
        <>
          <div className="history-list">
            {history.map((search) => {
              const isExpanded = expandedItems.has(search.id);
              const hasForecastData = search.weatherData && search.weatherData.length > 0;
              
              return (
                <div key={search.id} className="history-item">
                  <div className="history-header">
                    <div className="history-header-left">
                      <h3>📍 {search.city}</h3>
                      <span className="history-date">{formatDateWithTime(search.searchDate)}</span>
                    </div>
                    {hasForecastData && (
                      <button
                        className={`accordion-toggle ${isExpanded ? 'expanded' : ''}`}
                        onClick={() => toggleExpand(search.id)}
                        aria-label={isExpanded ? 'Sakrij detalje' : 'Prikaži detalje'}
                      >
                        <span className="accordion-icon">{isExpanded ? '▼' : '▶'}</span>
                        <span className="accordion-text">
                          {isExpanded ? 'Sakrij' : 'Prikaži'} prognozu
                        </span>
                      </button>
                    )}
                  </div>
                  
                  {/* Summary info - always visible */}
                  <div className="history-summary">
                    {search.days !== null ? (
                      <div className="history-forecast">
                        <div className="history-forecast-badge">
                          <span className="forecast-badge-icon">📅</span>
                          <span className="forecast-badge-text">
                            Prognoza za {search.days} {search.days === 1 ? 'dan' : 'dana'}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="history-current-weather">
                        <div className="history-details">
                          <div className="history-stat">
                            <span className="stat-label">Temperatura:</span>
                            <span className="stat-value">{Math.round(search.weatherData[0]?.temp || 0)}°C</span>
                          </div>
                          {search.weatherData[0]?.description && (
                            <div className="history-stat">
                              <span className="stat-label">Vrijeme:</span>
                              <span className="stat-value">{search.weatherData[0].description}</span>
                            </div>
                          )}
                        </div>
                        {search.weatherData[0]?.icon && (
                          <div className="history-weather-icon">
                            <img 
                              src={`https://openweathermap.org/img/wn/${search.weatherData[0].icon}@2x.png`}
                              alt={search.weatherData[0].description}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Accordion content - forecast details */}
                  {hasForecastData && (
                    <div className={`accordion-content ${isExpanded ? 'expanded' : ''}`}>
                      <WeatherGrid data={search.weatherData} />
                      <WeatherChart 
                        filteredData={createFilteredData(search.weatherData)}
                        originalData={search.weatherData}
                        selectedTimePeriods={[]}
                        selectedDays={[]}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {renderPagination()}
        </>
      )}
    </div>
  );
};

export default SearchHistory;

