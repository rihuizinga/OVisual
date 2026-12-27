import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { haalVoertuigen, leesVoertuigen } from './voertuigen.ts';

const NU = Date.parse('2026-12-28T10:00:00Z');
const tekst = (waarde: string) => [...new TextEncoder().encode(waarde)];
const veld = (nummer: number, inhoud: number[]) => [nummer * 8 + 2, inhoud.length, ...inhoud];
const komma = (nummer: number, waarde: number) => [nummer * 8 + 5, ...new Uint8Array(new Float32Array([waarde]).buffer)];
function getal(nummer: number, waarde: number) {
  const uit = [nummer * 8];
  for (let rest = waarde; ; rest = Math.floor(rest / 128)) {
    if (rest < 128) return [...uit, rest];
    uit.push((rest % 128) + 128);
  }
}
const voertuig = (rit: string, sec: number, status = 2) => veld(2, veld(4, [
  ...veld(1, veld(1, tekst(rit))), ...veld(2, [...komma(1, 52.0067), ...komma(2, 4.3564)]),
  ...getal(4, status), ...getal(5, sec), ...veld(8, veld(2, tekst('6017'))),
]));
const bericht = new Uint8Array([
  ...veld(1, veld(1, tekst('2.0'))), ...voertuig('389368401', NU / 1000 - 20, 1), ...voertuig('oud', NU / 1000 - 600),
]);

beforeEach(() => vi.useFakeTimers({ now: NU }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('leest plek, wagennummer en of hij bij de halte staat', () => {
  const plek = leesVoertuigen(bericht).get('389368401')!;
  expect(plek.lat).toBeCloseTo(52.0067, 4);
  expect(plek).toMatchObject({ wagen: '6017', bijHalte: true, moment: new Date(NU - 20_000).toISOString() });
});

test('een afgekapt bestand geeft een fout, geen halve gegevens', () => {
  expect(() => leesVoertuigen(bericht.subarray(0, bericht.length - 5))).toThrow();
});

test('oude plekken tellen niet, en na "te vaak gevraagd" vragen we een kwartier niets', async () => {
  const haal = vi.fn(async () => new Response(bericht));
  vi.stubGlobal('fetch', haal);
  const plek = await haalVoertuigen();
  expect(plek('389368401')?.wagen).toBe('6017');
  expect(plek('oud')).toBeNull();
  await haalVoertuigen();
  expect(haal).toHaveBeenCalledTimes(1);

  haal.mockImplementation(async () => new Response('', { status: 429 }));
  vi.advanceTimersByTime(60_000);
  expect((await haalVoertuigen())('389368401')).toBeNull();
  vi.advanceTimersByTime(10 * 60_000);
  await haalVoertuigen();
  expect(haal).toHaveBeenCalledTimes(2);
  vi.advanceTimersByTime(6 * 60_000);
  await haalVoertuigen();
  expect(haal).toHaveBeenCalledTimes(3);
});
