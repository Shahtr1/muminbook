import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import * as path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        'src/**/*.test.{ts,tsx}',
        '*.config.ts',
        'src/**/components/**',
        'src/**/pages/**',
        'src/app/{AppContainer,Features}.tsx',
        'src/app/navigation/{Navbar,NavItem,NavMenuItem}.tsx',
        'src/app/navigation/menus/**',
        'src/features/{account,dashboard,family-tree,legal}/**/*.tsx',
        'src/features/admin/{Admin,AdminFamilyTree,Forbidden,SuperBoard}.tsx',
        'src/features/auth/ResetPasswordForm.tsx',
        'src/features/reading/divisions/*.tsx',
        'src/features/suhuf/{Suhuf,SuhufWorkspaceContext}.tsx',
        'src/ui/*.tsx',
        'src/**/*Data.ts',
        'src/**/types.ts',
        'src/ui/{forms,icons,modals,sidebar,theme,toast}/**',
        'public/**',
        'dist/**',
        'dist-mobile/**',
        'android/**',
        'ios/**',
      ],
      thresholds: {
        lines: 30,
        functions: 30,
        branches: 30,
        statements: 30,
      },
    },
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules/', 'dist/'],
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
});
