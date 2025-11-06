/**
 * Provjerava je li greška vezana uz mrežu (backend nije dostupan)
 * @param error - Error objekt
 * @returns true ako je greška vezana uz mrežu, inače false
 */
export const isNetworkError = (error: any): boolean => {
  return error?.code === 'ECONNREFUSED' || error?.message?.includes('Network Error');
};

/**
 * Dobiva user-friendly poruku o grešci
 * @param error - Error objekt
 * @param defaultMessage - Default poruka ako se ne može odrediti specifična greška
 * @param networkErrorMessage - Poruka za mrežne greške (ako backend nije dostupan)
 * @returns User-friendly poruka o grešci
 */
export const getErrorMessage = (
  error: any,
  defaultMessage: string = 'Došlo je do greške.',
  networkErrorMessage?: string
): string => {
  if (isNetworkError(error)) {
    return networkErrorMessage || 'Backend nije dostupan. Provjerite da li je backend pokrenut.';
  }
  
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  
  if (error?.message) {
    return error.message;
  }
  
  return defaultMessage;
};

