declare const __APP_API_URL__: string | undefined;

/**
 * Obtiene la URL base de la API del backend desde variables de entorno.
 */
export function getApiBaseUrl(): string {
  if (typeof __APP_API_URL__ !== 'undefined' && __APP_API_URL__) {
    return __APP_API_URL__;
  }
  if (typeof process !== 'undefined' && process.env?.VITE_API_URL) {
    return process.env.VITE_API_URL;
  }
  return 'http://localhost:3000/api';
}
