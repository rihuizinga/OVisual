import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { haalHaltevertrekken, leesHaltevertrek, type TransitousVertrek } from './haltevertrekken.ts';

vi.mock('../ovapi/voertuigen.ts', () => ({
  haalVoertuigen: async () => (rit: string) =>
    (rit === '389368401' ? { lat: 52, lng: 4.36, moment: '2026-12-28T10:00:00Z', wagen: '6017', bijHalte: false } : null),
}));

const NU = Date.parse('2026-12-28T10:00:00Z');
const over = (min: number) => new Date(NU + min * 60_000).toISOString();
const bron = (min: number, anders: Partial<TransitousVertrek> = {}): TransitousVertrek => ({
  place: { scheduledDeparture: over(min), departure: over(min + 3), track: 'H', pickupType: 'NORMAL' },
  mode: 'BUS', realTime: true, headsign: 'Tanthof', agencyName: 'EBS', routeColor: '68257A', routeShortName: '64',
  tripId: '20261228_11:05_nl-OpenOV_389368401', ...anders,
});

beforeEach(() => vi.useFakeTimers({ now: NU }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('vertraging telt alleen als de bron live is', () => {
  expect(leesHaltevertrek(bron(5))).toMatchObject({ lijn: '64', perron: 'H', kleur: '#68257a', live: true, verwacht: over(8) });
  expect(leesHaltevertrek(bron(5, { realTime: false }))).toMatchObject({ live: false, gepland: over(5), verwacht: over(5) });
});

test('een bus die hier eindigt of een trein staat niet op het bord', () => {
  const { place } = bron(5);
  expect(leesHaltevertrek(bron(5, { place: { ...place, pickupType: 'NOT_ALLOWED' } }))).toBeNull();
  expect(leesHaltevertrek(bron(5, { mode: 'REGIONAL_RAIL' }))).toBeNull();
});

test('vraagt hooguit eens per vijf minuten, en valt bij een storing terug op de dienstregeling', async () => {
  const haal = vi.fn(async () => Response.json({ stopTimes: [bron(30), bron(5)] }));
  vi.stubGlobal('fetch', haal);
  const eerst = await haalHaltevertrekken('DT');
  expect(eerst?.map(({ verwacht }) => verwacht)).toEqual([over(8), over(33)]);
  expect(eerst?.[0]?.plek?.wagen).toBe('6017');
  vi.advanceTimersByTime(4 * 60_000);
  await haalHaltevertrekken('DT');
  expect(haal).toHaveBeenCalledTimes(1);

  haal.mockImplementation(async () => new Response('', { status: 500 }));
  vi.advanceTimersByTime(4 * 60_000);
  expect(await haalHaltevertrekken('DT')).toMatchObject([{ gepland: over(30), verwacht: over(30), live: false }]);
  vi.advanceTimersByTime(4 * 60 * 60_000);
  expect(await haalHaltevertrekken('DT')).toBeNull();
});

test('een station zonder busstation dat we kennen kost geen verzoek', async () => {
  const haal = vi.fn();
  vi.stubGlobal('fetch', haal);
  expect(await haalHaltevertrekken('UT')).toEqual([]);
  expect(haal).not.toHaveBeenCalled();
});
