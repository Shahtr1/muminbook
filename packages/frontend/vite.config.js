import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ mode }) => {
  if (mode === 'mobile') {
    const { VITE_API_URL } = loadEnv(mode, process.cwd());
    const api =
      VITE_API_URL && URL.canParse(VITE_API_URL) ? new URL(VITE_API_URL) : null;
    if (!api || api.protocol !== 'https:' || api.username || api.password) {
      throw new Error(
        'Set VITE_API_URL to an HTTPS API URL without credentials for the mobile build.'
      );
    }
  }

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './vitest.setup.js',
    },
  };
});
