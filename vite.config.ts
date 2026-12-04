/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react({
      babel: { plugins: ['babel-plugin-react-compiler'] },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rollupOptions: {
      output: {
        // Libraries get files of their own, so a deploy that changes only app code leaves them in
        // returning visitors' caches. Highcharts stays with the Administration page, which loads it.
        manualChunks: (id) => {
          if (!id.includes('/node_modules/') || id.includes('/highcharts/')) return undefined;
          if (id.includes('/@supabase/')) return 'supabase';
          if (/\/node_modules\/(react|react-dom|react-router|scheduler)\//.test(id)) return 'react';
          return 'vendor';
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    env: { VITE_USE_MOCKS: 'true' },
    css: false,
  },
});
