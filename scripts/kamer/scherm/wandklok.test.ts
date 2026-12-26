// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { geleden, klokstand } from '../logica/klok.ts';
import { balktekst } from './onderdelen.ts';
import { maakWandklok } from './wandklok.ts';
import type { Stand } from '../typen.ts';

const FOTO = '2026-12-26T10:05:00Z';
const foto = { bron: 'momentopname', gemaakt: FOTO } as Stand;

function hangOp() {
  document.body.innerHTML = '<svg><g class="klok"></g></svg>';
  const svg = document.querySelector('svg')!;
  let terug: number | undefined;
  const klok = maakWandklok(
    svg,
    () => terug,
    () => undefined,
  );
  klok.begin();
  const graden = () => ['--uur', '--minuut', '--seconde'].map((naam) => svg.style.getPropertyValue(naam));
  const kijkTerug = (moment?: number) => {
    terug = moment;
    klok.zet();
  };
  return { svg, graden, kijkTerug };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-26T10:17:30.400Z'));
});
afterEach(() => vi.useRealTimers());

test('de klok toont de echte Nederlandse tijd, niet die van de foto', () => {
  const { graden, svg } = hangOp();
  expect(graden()).toEqual(['338.5deg', '102deg', '180deg']);
  expect(svg.dataset.licht).toBe('dag');
  expect(svg.querySelector('.klok')!.getAttribute('aria-label')).toBe('Klok: 11:17');
});

test('de klok tikt gelijk met de hele seconde', () => {
  const { graden } = hangOp();
  vi.advanceTimersByTime(599);
  expect(graden()[2]).toBe('180deg');
  vi.advanceTimersByTime(1);
  expect(graden()[2]).toBe('186deg');
  vi.advanceTimersByTime(29_000);
  expect(graden().slice(1)).toEqual(['108deg', '0deg']);
});

test('na slapen klopt de klok meteen, en buiten is het dan ook donker', () => {
  const { graden, svg } = hangOp();
  vi.setSystemTime(new Date('2026-12-26T21:30:00Z'));
  document.dispatchEvent(new Event('visibilitychange'));
  expect(graden()).toEqual(['675deg', '180deg', '0deg']);
  expect(svg.dataset.licht).toBe('nacht');
});

test('terugkijken toont de tijd van toen, en Nu brengt de echte tijd terug', () => {
  const { graden, kijkTerug } = hangOp();
  kijkTerug(Date.parse('2026-12-26T09:40:05Z'));
  expect(graden()).toEqual(['320deg', '240deg', '30deg']);
  vi.advanceTimersByTime(5000);
  expect(graden()).toEqual(['320deg', '240deg', '30deg']);
  kijkTerug();
  expect(graden()).toEqual(['338.5deg', '102deg', '210deg']);
});

test('zomertijd telt mee', () => {
  expect(klokstand(Date.parse('2026-07-01T10:00:00Z'))).toMatchObject({ uren: 12, minuten: 0 });
});

test('de balk zegt van wanneer de foto is', () => {
  expect(balktekst(foto, undefined, Date.now())).toBe('Laatste stand van 11:05, 12 min geleden');
  expect(balktekst(foto, undefined, Date.parse('2026-12-28T10:05:00Z'))).toBe('Laatste stand van 26 dec 11:05, 2 dagen geleden');
  expect(balktekst(foto, Date.parse('2026-12-26T09:40:00Z'), Date.now())).toBe('Terug naar 26 dec 10:40');
  expect(balktekst({ ...foto, bron: 'live' }, undefined, Date.now())).toBe('Nu 11:17');
});

test('geleden rondt nooit naar boven af', () => {
  expect(geleden(FOTO, Date.parse(FOTO) + 59_000)).toBe('zojuist');
  expect(geleden(FOTO, Date.parse(FOTO) + 119 * 60_000)).toBe('1 uur geleden');
});
