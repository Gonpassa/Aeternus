/// <reference types="vitest/config" />
import path from 'node:path';
import { defineConfig } from 'vite';
import viteReact from '@vitejs/plugin-react';
import { TanStackRouterVite } from '@tanstack/router-plugin/vite';
import { precachePlugin } from './sw/precachePlugin';

export default defineConfig(({ command }) => ({
  plugins: [
    TanStackRouterVite({ routeFileIgnorePattern: '\\.test\\.tsx$' }),
    viteReact({
      babel: {
        plugins: command === 'serve' ? ['@locator/babel-jsx/dist/index.js'] : [],
      },
    }),
    precachePlugin(),
  ],
  resolve: {
    preserveSymlinks: true,
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: `http://localhost:${process.env.VITE_BACKEND_PORT || 3000}`,
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.tsx'],
    globals: false,
  },
}));
