import type { CSSProperties } from 'react';

export const weatherConditionTranslations: Record<string, string> = {
  'Clear': 'Sunčano',
  'Clouds': 'Oblačno',
  'Rain': 'Kišovito',
  'Drizzle': 'Slaba kiša',
  'Thunderstorm': 'Grmljavina',
  'Snow': 'Snijeg',
  'Mist': 'Magla',
  'Smoke': 'Dim',
  'Haze': 'Izmaglica',
  'Dust': 'Prašina',
  'Fog': 'Magla',
  'Sand': 'Pijesak',
  'Ash': 'Pepeo',
  'Squall': 'Oluja',
  'Tornado': 'Tornado',
};

export const translateCondition = (condition: string): string => {
  return weatherConditionTranslations[condition] || condition;
};

export const getBackgroundImage = (description: string, iconCode: string): string | null => {
  if (!iconCode) return null;
  
  // Ukloni @2x i slične sufixe, uzmi samo osnovni kod
  const code = iconCode.split('@')[0].toLowerCase();
  
  // Mapiranje icon kodova na pozadinske slike
  // OpenWeatherMap icon kodovi: https://openweathermap.org/weather-conditions
  const backgroundMap: { [key: string]: string } = {
    // 01 - Clear sky
    '01d': '/backgrounds/clear-sky.jpg',      // Clear sky day
    '01n': '/backgrounds/clear-sky-night.jpg', // Clear sky night
    
    // 02 - Few clouds
    '02d': '/backgrounds/clouds.jpg',         // Few clouds day
    '02n': '/backgrounds/clouds-night.jpg',   // Few clouds night
    
    // 03 - Scattered clouds
    '03d': '/backgrounds/clouds.jpg',          // Scattered clouds day
    '03n': '/backgrounds/clouds-night.jpg',    // Scattered clouds night
    
    // 04 - Broken clouds / Overcast
    '04d': '/backgrounds/clouds.jpg',          // Broken clouds day
    '04n': '/backgrounds/clouds-night.jpg',    // Broken clouds night
    
    // 09 - Shower rain / Drizzle
    '09d': '/backgrounds/rain.jpg',           // Shower rain day
    '09n': '/backgrounds/rain-night.jpg',      // Shower rain night
    
    // 10 - Rain
    '10d': '/backgrounds/rain.jpg',            // Rain day
    '10n': '/backgrounds/rain-night.jpg',      // Rain night
    
    // 11 - Thunderstorm (nema noćnu verziju)
    '11d': '/backgrounds/thunderstorm.jpg',    // Thunderstorm day
    '11n': '/backgrounds/thunderstorm.jpg',   // Thunderstorm night
    
    // 13 - Snow
    '13d': '/backgrounds/snow.jpg',            // Snow day
    '13n': '/backgrounds/snow-night.jpg',     // Snow night
    
    // 50 - Mist / Fog / Haze (nema noćnu verziju)
    '50d': '/backgrounds/mist.jpg',           // Mist day
    '50n': '/backgrounds/mist.jpg',           // Mist night
  };
  
  // Provjeri direktno po icon kodu
  if (backgroundMap[code]) {
    return backgroundMap[code];
  }
  
  // Fallback: provjeri po opisu ako icon kod nije prepoznat
  if (description) {
    const desc = description.toLowerCase();
    const currentHour = new Date().getHours();
    const isNight = code.endsWith('n') || (!code.includes('d') && (currentHour >= 18 || currentHour < 6));
    
    if (desc.includes('thunderstorm') || desc.includes('thunder')) {
      return '/backgrounds/thunderstorm.jpg';
    }
    if (desc.includes('snow')) {
      return isNight ? '/backgrounds/snow-night.jpg' : '/backgrounds/snow.jpg';
    }
    if (desc.includes('rain') || desc.includes('drizzle') || desc.includes('shower')) {
      return isNight ? '/backgrounds/rain-night.jpg' : '/backgrounds/rain.jpg';
    }
    if (desc.includes('fog')) {
      return '/backgrounds/fog.jpg';
    }
    if (desc.includes('mist') || desc.includes('haze')) {
      return '/backgrounds/mist.jpg';
    }
    if (desc.includes('cloud') || desc.includes('overcast')) {
      return isNight ? '/backgrounds/clouds-night.jpg' : '/backgrounds/clouds.jpg';
    }
    if (desc.includes('clear') || desc.includes('sunny')) {
      return isNight ? '/backgrounds/clear-sky-night.jpg' : '/backgrounds/clear-sky.jpg';
    }
  }
  
  // Default: nema pozadinske slike (koristi se gradient)
  return null;
};

/**
 * Određuje vremenski period dana na temelju sata
 * @param hour - Sat u danu (0-23)
 * @returns Vremenski period ili null ako je sat izvan opsega
 */
export const getTimeOfDay = (hour: number): 'morning' | 'afternoon' | 'evening' | 'night' | null => {
  if (hour >= 0 && hour < 6) return 'night';
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  if (hour >= 18 && hour < 24) return 'evening';
  return null;
};

/**
 * Filtrira podatke prognoze tako da za svaki dan uzme najbliži podatak oko podneva (12h)
 * Koristi se za prikaz prognoze gdje želimo jedan podatak po danu
 * @param weatherData - Niz podataka prognoze
 * @returns Filtrirani podaci - jedan podatak po danu (najbliži podnevu)
 */
export const createFilteredData = <T extends { date: string; hour: number }>(weatherData: T[]): T[] => {
  if (!weatherData || weatherData.length === 0) {
    return [];
  }

  const groupedByDate = new Map<string, T[]>();
  weatherData.forEach(item => {
    if (!groupedByDate.has(item.date)) {
      groupedByDate.set(item.date, []);
    }
    groupedByDate.get(item.date)!.push(item);
  });
  
  // Za svaki dan, uzmi najbliži podatak oko podneva (12h)
  const filteredData: T[] = [];
  Array.from(new Set(weatherData.map(d => d.date))).sort().forEach(date => {
    const dayItems = groupedByDate.get(date) || [];
    if (dayItems.length > 0) {
      const closestToNoon = dayItems.reduce((closest, current) => {
        const closestDiff = Math.abs(closest.hour - 12);
        const currentDiff = Math.abs(current.hour - 12);
        return currentDiff < closestDiff ? current : closest;
      });
      filteredData.push(closestToNoon);
    }
  });
  
  return filteredData;
};

/**
 * Kreira CSS stil za pozadinsku sliku s linear gradientom
 * @param backgroundImage - Putanja do pozadinske slike
 * @returns CSS style objekt ili undefined ako nema slike
 */
export const createBackgroundStyle = (backgroundImage: string | null): CSSProperties | undefined => {
  if (!backgroundImage) return undefined;
  
  return {
    backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url(${backgroundImage})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
  };
};

