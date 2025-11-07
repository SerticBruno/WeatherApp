import apiClient from './api';
import { isNetworkError, getErrorMessage } from '../utils/errorUtils';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  confirmPassword?: string;
}

export interface AuthResponse {
  token: string;
  email: string;
  expiresAt: string;
}


export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await apiClient.post<AuthResponse>('/auth/login', credentials);
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('userEmail', response.data.email);
      }
      return response.data;
    } catch (error: any) {
      // Prikazujemo user-friendly poruke o greškama
      if (error.response?.status === 401) {
        throw new Error('Neispravan email ili lozinka.');
      } else if (isNetworkError(error)) {
        throw new Error('Backend server nije dostupan. Provjerite da li je backend pokrenut.');
      } else {
        throw new Error(getErrorMessage(error, 'Greška pri prijavi. Molimo pokušajte ponovno.'));
      }
    }
  },

  async register(data: RegisterData): Promise<AuthResponse> {
    try {
      const response = await apiClient.post<AuthResponse>('/auth/register', {
        email: data.email,
        password: data.password,
        confirmPassword: data.confirmPassword || data.password,
      });
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('userEmail', response.data.email);
      }
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 400) {
        const message = error.response.data?.message || 'Registracija nije uspjela. Provjerite unesene podatke.';
        const apiError = new Error(message) as any;
        
        if (error.response.data?.errors) {
          const errorsObj = error.response.data.errors;
          const errorMessages: string[] = [];
          
          Object.keys(errorsObj).forEach((key) => {
            if (Array.isArray(errorsObj[key])) {
              errorMessages.push(...errorsObj[key]);
            }
          });
          
          apiError.response = { data: { errors: errorMessages } };
        }
        throw apiError;
      } else if (isNetworkError(error)) {
        throw new Error('Backend server nije dostupan. Provjerite da li je backend pokrenut.');
      } else {
        throw new Error(getErrorMessage(error, 'Greška pri registraciji. Molimo pokušajte ponovno.'));
      }
    }
  },

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
  },

  getToken(): string | null {
    return localStorage.getItem('token');
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem('token');
  },
};
