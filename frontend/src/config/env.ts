/**
 * Obtiene la URL base de la API del backend desde variables de entorno.
 */
export function getApiBaseUrl(): string {
  if (typeof process !== 'undefined' && process.env?.VITE_API_URL) {
    return process.env.VITE_API_URL;
  }
  return 'http://localhost:3000/api';
}
