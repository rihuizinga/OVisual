// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const DELFT = { code: 'DT', lat: 52.00667, lng: 4.35639 };
const haal = vi.fn<(url: string | URL) => Promise<Response>>();
const gelukt = (time: string) => Response.json({
  current: { time, interval: 900, temperature_2m: 4, precipitation: 0, cloud_cover: 80, weather_code: 3, wind_speed_10m: 18 },
});
const metWeer = (antwoord: () => Response) => haal.mockImplementation(async (url) =>
  String(url).includes('open-meteo') ? antwoord() : Response.json({ payload: [DELFT] }));
const keerGevraagd = () => haal.mock.calls.filter(([url]) => String(url).includes('open-meteo')).length;
const om = (tijd: string) => vi.setSystemTime(new Date(`2026-12-26T${tijd}:00Z`));

let haalWeer: typeof import('./weer.ts').haalWeer;
beforeEach(async () => {
  haal.mockReset();
  vi.stubGlobal('fetch', haal);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.resetModules();
  ({ haalWeer } = await import('./weer.ts'));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('geeft bij een weigering het laatste weer met zijn eigen tijd, hooguit drie uur', async () => {
  om('12:05');
  metWeer(() => gelukt('2026-12-26T12:00'));
  const eerste = await haalWeer('DT');
  expect(eerste).toMatchObject({ omschrijving: 'bewolkt', gemeten: '2026-12-26T12:00:00.000Z' });
  metWeer(() => new Response('', { status: 429 }));
  om('14:50');
  expect(await haalWeer('DT')).toEqual(eerste);
  om('15:10');
  expect(await haalWeer('DT')).toBeNull();
});

test('vraagt na een weigering een paar minuten niets', async () => {
  om('12:00');
  metWeer(() => new Response('', { status: 429 }));
  expect(await haalWeer('DT')).toBeNull();
  om('12:04');
  await haalWeer('DT');
  expect(keerGevraagd()).toBe(1);
  metWeer(() => gelukt('2026-12-26T12:00'));
  om('12:06');
  expect(await haalWeer('DT')).toMatchObject({ omschrijving: 'bewolkt' });
});
