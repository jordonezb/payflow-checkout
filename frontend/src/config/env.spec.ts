import { getApiBaseUrl } from './env';

describe('getApiBaseUrl', () => {
  const originalEnv = process.env.VITE_API_URL;
  const globalRecord = globalThis as Record<string, unknown>;

  afterEach(() => {
    delete globalRecord.__APP_API_URL__;
    if (originalEnv === undefined) {
      delete process.env.VITE_API_URL;
    } else {
      process.env.VITE_API_URL = originalEnv;
    }
  });

  it('usa __APP_API_URL__ cuando está inyectada en build de Vite', () => {
    globalRecord.__APP_API_URL__ = 'https://payflow-api-tau.vercel.app/api';

    expect(getApiBaseUrl()).toBe('https://payflow-api-tau.vercel.app/api');
  });

  it('usa process.env.VITE_API_URL como respaldo en entorno Node/Jest', () => {
    process.env.VITE_API_URL = 'https://api.example.com/api';

    expect(getApiBaseUrl()).toBe('https://api.example.com/api');
  });

  it('retorna localhost por defecto cuando no hay variable configurada', () => {
    delete process.env.VITE_API_URL;

    expect(getApiBaseUrl()).toBe('http://localhost:3000/api');
  });
});
