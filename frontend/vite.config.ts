import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@app': path.resolve(currentDir, 'src/app'),
        '@features': path.resolve(currentDir, 'src/features'),
        '@components': path.resolve(currentDir, 'src/components'),
        '@services': path.resolve(currentDir, 'src/services'),
        '@utils': path.resolve(currentDir, 'src/utils'),
      },
    },
    define: {
      __APP_API_URL__: JSON.stringify(
        env.VITE_API_URL || process.env.VITE_API_URL || 'http://localhost:3000/api',
      ),
      'process.env.VITE_API_URL': JSON.stringify(
        env.VITE_API_URL || process.env.VITE_API_URL || 'http://localhost:3000/api',
      ),
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
    },
  };
});
