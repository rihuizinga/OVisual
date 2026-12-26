import { afterEach, expect, test, vi } from 'vitest';
import { haalWeer } from './haalWeer';

const METING = { current: {
  time: '2026-12-26T12:00', interval: 900, temperature_2m: 4, precipitation: 0, cloud_cover: 80, weather_code: 3, wind_speed_10m: 18,
} };
const fout = () => new Response('', { status: 502 });
const adressen: string[] = [];

function metAntwoorden(antwoorden: Record<'weer' | 'plek' | 'open-meteo', () => Response>) {
  adressen.length = 0;
  vi.stubGlobal('fetch', async (url: string) => {
    adressen.push(url);
    return url.includes('open-meteo') ? antwoorden['open-meteo']() : url.includes('/plek') ? antwoorden.plek() : antwoorden.weer();
  });
}
afterEach(() => vi.unstubAllGlobals());

const plek = () => Response.json({ lat: 52.00667, lng: 4.35639 });

test('vraagt het weer zelf als de server het niet weet, met alleen de plek van het station', async () => {
  for (const weer of [fout, () => Response.json(null)]) {
    metAntwoorden({ weer, plek, 'open-meteo': () => Response.json(METING) });
    expect(await haalWeer('DT')).toMatchObject({ omschrijving: 'bewolkt', temperatuur: 4 });
    const vraag = new URL(adressen.at(-1)!).searchParams;
    expect([...vraag.keys()]).toEqual(['latitude', 'longitude', 'current']);
    expect([vraag.get('latitude'), vraag.get('longitude')]).toEqual(['52.01', '4.36']);
  }
});

test('laat Open-Meteo met rust als de server het weer heeft', async () => {
  metAntwoorden({ weer: () => Response.json({ omschrijving: 'helder' }), plek, 'open-meteo': fout });
  expect(await haalWeer('DT')).toEqual({ omschrijving: 'helder' });
  expect(adressen).toHaveLength(1);
});

test('verzint geen weer als alles weigert', async () => {
  metAntwoorden({ weer: fout, plek, 'open-meteo': fout });
  await expect(haalWeer('DT')).rejects.toThrow();
});
