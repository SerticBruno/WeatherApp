/**
 * Formatira datum u kratki format (samo datum) - koristi se u Statistics
 * @param dateString - ISO format datuma (npr. "2024-01-15")
 * @returns Formatiran datum (npr. "15.1.2024")
 */
export const formatDateShort = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('hr-HR');
};

/**
 * Formatira datum s vremenom - koristi se u SearchHistory
 * @param dateString - ISO format datuma (npr. "2024-01-15T10:30:00")
 * @returns Formatiran datum i vrijeme (npr. "15.01.2024, 10:30")
 */
export const formatDateWithTime = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleString('hr-HR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Formatira datum za graf - koristi se u WeatherChart
 * @param dateString - ISO format datuma (npr. "2024-01-15")
 * @returns Formatiran datum (npr. "15.1.")
 */
export const formatDateChart = (dateString: string): string => {
  const date = new Date(dateString);
  return `${date.getDate()}.${date.getMonth() + 1}.`;
};

/**
 * Formatira datum za grid prikaz - koristi se u WeatherGrid
 * @param dateString - ISO format datuma (npr. "2024-01-15")
 * @returns Objekt s imenom dana i formatiranim datumom
 */
export const formatDateGrid = (dateString: string): { dayName: string; dateStr: string } => {
  const date = new Date(dateString);
  const days = ['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota'];
  const dayName = days[date.getDay()];
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return { dayName, dateStr: `${day}.${month}.${year}.` };
};

/**
 * Formatira datum za prikaz u filterima - koristi se u WeatherFilters
 * @param dateString - ISO format datuma (npr. "2024-01-15")
 * @returns Formatiran datum s imenom dana (npr. "Ponedjeljak, 15.01.2024.")
 */
export const formatDateForDisplay = (dateString: string): string => {
  const date = new Date(dateString);
  const days = ['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota'];
  const dayName = days[date.getDay()];
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${dayName}, ${day}.${month}.${year}.`;
};

/**
 * Formatira datum u YYYY-MM-DD format
 * @param date - Date objekt
 * @returns Formatiran datum (npr. "2024-01-15")
 */
export const formatDateToYYYYMMDD = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Formatira datum u YYYY-MM-DD format iz UTC datuma
 * @param date - Date objekt (UTC)
 * @returns Formatiran datum (npr. "2024-01-15")
 */
export const formatUTCDateToYYYYMMDD = (date: Date): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Izračunava lokalno vrijeme grada na temelju timezone offseta
 * @param timezoneOffset - Timezone offset u sekundama od UTC
 * @returns Date objekt s lokalnim vremenom grada
 */
export const getCityLocalTime = (timezoneOffset?: number): Date => {
  if (timezoneOffset !== undefined) {
    const utcNow = Date.now();
    const cityLocalTimeMs = utcNow + (timezoneOffset * 1000);
    return new Date(cityLocalTimeMs);
  }
  return new Date();
};

/**
 * Formatira vrijeme u HH:MM format
 * @param date - Date objekt
 * @returns Formatirano vrijeme (npr. "14:30")
 */
export const formatTime = (date: Date): string => {
  const hours = date.getUTCHours().toString().padStart(2, '0');
  const minutes = date.getUTCMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
};

/**
 * Formatira vrijeme grada na temelju timezone offseta
 * @param timezoneOffset - Timezone offset u sekundama od UTC
 * @returns Formatirano vrijeme (npr. "14:30")
 */
export const formatCityTime = (timezoneOffset?: number): string => {
  const localTime = getCityLocalTime(timezoneOffset);
  return formatTime(localTime);
};

