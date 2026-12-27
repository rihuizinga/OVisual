import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { Verdeler } from './scripts/proeven/verdeler.ts';
import { offline } from './scripts/offline/plugin.ts';

/** In een git-worktree staan de pakketten in de hoofdmap. */
const pakketten = join(dirname(createRequire(import.meta.url).resolve('vite/package.json')), '..');

export default defineConfig({
  base: process.env.BASISPAD ?? '/',
  plugins: [react(), offline(process.env.VITE_OFFLINE !== 'nee')],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: Number(process.env.WEB_PORT ?? 5173),
    proxy: { '/api': `http://localhost:${process.env.PORT ?? 3001}` },
    fs: { allow: ['.', pakketten] },
    watch: { ignored: ['**/.claude/**', '**/.huiskamer/**'] },
  },
  // Meerdere agents testen tegelijk op één computer: rustig aan, en genoeg tijd per test.
  test: {
    environment: 'jsdom',
    exclude: ['node_modules/**', '.claude/**'],
    testTimeout: 30_000,
    maxWorkers: 2,
    sequence: { sequencer: Verdeler },
  },
});
