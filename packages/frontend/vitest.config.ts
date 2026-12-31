import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import * as path from 'path';

const criticalCoverage = {
  perFile: true,
  lines: 71,
  functions: 71,
  branches: 71,
  statements: 71,
} as const;

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      allowExternal: true,
      include: [
        'src/**/*.{ts,tsx}',
        '../{admin,platform/web,suhuf,explorer,sada}/src/**/*.{ts,tsx}',
      ],
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        '**/*.test.{ts,tsx}',
        '*.config.ts',
        'src/**/components/**',
        'src/**/pages/**',
        'src/app/Features.tsx',
        'src/app/shell/AppContainer.tsx',
        'src/app/navigation/{Navbar,NavItem,NavMenuItem}.tsx',
        'src/app/navigation/menus/**',
        'src/features/{account,dashboard,family-tree,legal}/**/*.tsx',
        '../admin/src/shell/{Admin,Forbidden}.tsx',
        '../admin/src/family-tree/AdminFamilyTree.tsx',
        '../admin/src/analytics/SuperBoard.tsx',
        'src/features/auth/ResetPasswordForm.tsx',
        'src/features/reading/divisions/*.tsx',
        '../suhuf/src/Suhuf.tsx',
        '../platform/web/src/ui/!(ProgressiveImage).tsx',
        '../{platform/web,suhuf,explorer}/src/**/components/**',
        '../{platform/web,suhuf}/src/**/pages/**',
        '../explorer/src/**/pages/**/!(bookCovers).{ts,tsx}',
        'src/**/*Data.ts',
        'src/**/types.ts',
        '../platform/web/src/ui/{forms,icons,modals,sidebar,theme,toast}/**',
        'public/**',
        'dist/**',
        'dist-mobile/**',
        'android/**',
        'ios/**',
      ],
      thresholds: {
        lines: 70.1,
        functions: 70.1,
        branches: 70.1,
        statements: 70.1,
        'src/lib/api/client/*.ts': criticalCoverage,
        'src/app/window-apps/suhuf/androidOfflineBooks.ts': criticalCoverage,
        'src/features/apps/hooks/useAppsDashboardConfig.ts': criticalCoverage,
        '../sada/src/components/StreamedRecitation.tsx': criticalCoverage,
        '../suhuf/src/bookAnnotationSelection.ts': criticalCoverage,
        '../admin/src/config/AdminConfigPage.tsx': criticalCoverage,
      },
    },
    include: [
      'src/**/*.{test,spec}.{ts,tsx}',
      '../{admin,platform/web,suhuf,explorer,sada}/src/**/*.{test,spec}.{ts,tsx}',
    ],
    exclude: ['node_modules/', 'dist/'],
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
});
