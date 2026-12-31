import { defineConfig } from 'vitest/config';
import * as path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      allowExternal: true,
      include: [
        'src/**/*.ts',
        '../{platform/server/src,admin/server/src,explorer/server/src,suhuf/server/src}/**/*.ts',
      ],
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        '**/__tests__/**',
        'src/__tests__/',
        '*.config.ts',
        'src/index.ts',
        'src/**/seed/**',
        'src/**/*.model.ts',
        'src/**/*.route.ts',
        '../explorer/server/src/jobs/trashCleanupJob.ts',
        '../{admin,explorer,suhuf}/server/src/**/*.{model,route}.ts',
        'src/constants/**',
        'src/config/**',
        'dist/**',
        'scripts/**',
      ],
      thresholds: {
        lines: 60,
        functions: 60,
        branches: 60,
        statements: 60,
      },
    },
    include: [
      'src/**/*.{test,spec}.ts',
      '../{admin,explorer,suhuf}/server/src/**/*.{test,spec}.ts',
    ],
    exclude: ['node_modules/', 'dist/'],
  },
  resolve: {
    conditions: ['muminbook-server-source', 'node'],
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  ssr: {
    resolve: { conditions: ['muminbook-server-source', 'node'] },
  },
});
