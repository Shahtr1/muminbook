import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { webSearch } from './scripts/webSearch.ts';

export default defineConfig(({ command, isPreview, mode }) => {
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
    plugins: [react(), mode !== 'mobile' && webSearch()],
    // Preserve the existing bundle targets across the Vite major upgrade.
    build: {
      target: ['es2020', 'chrome87', 'edge88', 'firefox78', 'safari14'],
    },
    define: {
      'import.meta.env.LOCAL_QUERY_DEVTOOLS':
        command === 'serve' && !isPreview && mode === 'development',
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
    },
  };
});
