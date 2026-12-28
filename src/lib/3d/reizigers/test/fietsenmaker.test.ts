import { afterAll, expect, test, vi } from 'vitest';
import { maakFietsenmaker } from '../balie/fietsenmaker';
import { MIDDAG, maakDelft, zetKlok } from '../../winkel/station/test/delfthulp';
import type { Beeld } from '../beeld';

zetKlok(MIDDAG);
const delft = maakDelft();
afterAll(() => {
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const winkel = delft.station.fietswinkel!;
const beeld = { zet: () => {} } as unknown as Beeld;
const maak = (open: () => boolean, ziet = () => false) =>
  maakFietsenmaker({ winkel: { ...winkel, open }, vanaf: 3, zicht: { ziet, teken: () => true }, rustig: false });

test('de fietsenmaker staat op de vloer achter de toonbank, en je kunt er vanaf de hal naartoe lopen', () => {
  const { navigatie, station: { plekken } } = delft;
  expect(navigatie.vloerBij(winkel.sta)).not.toBeNull();
  expect(Math.hypot(winkel.sta.x - winkel.loket.x, winkel.sta.z - winkel.loket.z)).toBeCloseTo(1.8, 1);
  const hal = plekken.find(({ id }) => id === 'automaat-tussen')!;
  expect(navigatie.route(hal, winkel.loket)).not.toBeNull();
  expect(navigatie.route(hal, winkel.loket, { zonderTrappen: true })).not.toBeNull();
});

test('hij kijkt op als je voor de toonbank staat, en is er alleen als de winkel open is', () => {
  let open = true;
  let kijkt = true;
  const maker = maak(() => open, () => kijkt);
  const [mens] = maker.aanwezig();
  expect(mens).toMatchObject({ dienst: 'fietsenmaker', balie: { soort: 'fietswinkel' } });
  maker.ververs(0.5, { x: 0, y: 0, z: 0 }, beeld);
  expect(mens!.houding.gebaar).toBe('wachten');
  maker.ververs(0.5, winkel.loket, beeld);
  expect(mens!.houding.gebaar).toBe('luisteren');
  // Voor jouw ogen verdwijnt er niemand.
  open = false;
  maker.ververs(0.5, winkel.loket, beeld);
  expect(maker.aanwezig()).toHaveLength(1);
  kijkt = false;
  maker.ververs(0.5, winkel.loket, beeld);
  expect(maker.aanwezig()).toHaveLength(0);
});

test('zonder winkel is er niemand', () => {
  expect(maakFietsenmaker({ winkel: undefined, vanaf: 0, zicht: { ziet: () => true, teken: () => true }, rustig: false }).alle).toEqual([]);
});
