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
        '../{platform/server/src,admin/server,explorer/server,suhuf/server}/**/*.ts',
      ],
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        '**/__tests__/**',
        'src/__tests__/',
        '*.config.ts',
        'src/index.ts',
        'copy-file.ts',
        'src/**/seed/**',
        'src/**/*.model.ts',
        'src/**/*.route.ts',
        '../explorer/server/trashCleanupJob.ts',
        '../{admin,explorer,suhuf}/server/**/*.{model,route}.ts',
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
      '../{admin,explorer,suhuf}/server/**/*.{test,spec}.ts',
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
