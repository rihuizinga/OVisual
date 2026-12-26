import { join } from 'node:path';
import { defineConfig } from 'playwright/test';

const POORT = Number(process.env.E2E_PORT ?? 4190);
const ADRES = `http://localhost:${POORT}/`;
const UIT = process.env.E2E_UIT ?? join(__dirname, '../dist/e2e');

/** Speelt de belangrijkste paden na met vaste gegevens: geen server, geen internet nodig. */
export default defineConfig({
  testDir: __dirname,
  outputDir: join(UIT, 'resultaten'),
  workers: 1,
  expect: { timeout: 10_000 },
  reporter: 'list',
  // `--project snel` is binnen een minuut klaar; 3D duurt langer zonder grafische kaart.
  projects: [
    { name: 'snel', testMatch: ['reis.e2e.ts', 'storing.e2e.ts'], timeout: 20_000 },
    { name: 'uitgave', testMatch: 'uitgave.e2e.ts', timeout: 90_000 },
    { name: '3d', testMatch: 'driedee.e2e.ts', timeout: 120_000 },
  ],
  use: {
    baseURL: ADRES,
    locale: 'nl-NL',
    timezoneId: 'Europe/Amsterdam',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    trace: 'off',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  webServer: {
    // Met de ontwikkelstand aan, zodat de proef kan aflezen waar de camera staat.
    command: [
      `npx vite build --mode development --outDir "${UIT}/app" --emptyOutDir`,
      `npx vite preview --outDir "${UIT}/app" --port ${POORT} --strictPort`,
    ].join(' && '),
    cwd: join(__dirname, '..'),
    env: { NODE_ENV: 'development' },
    url: ADRES,
    timeout: 180_000,
    reuseExistingServer: true,
  },
});
