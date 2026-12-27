import { expect, test, vi } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import { pakUit, type IngepakteGrond } from '@/lib/wegen/inpakken';
import station from '@/services/omgeving/kaarten/DT.json';
import noord from '@/services/omgeving/kaarten/DT-noord.json';
import type { Plattegrond } from '@/services/ov/types';
import { straatStukken, voltooi } from '../../navigatie';
import { maakAanbouw } from './aanbouw';
import type { Stad } from './stad';
import type { Aanbouw } from './stadskaart';

const plattegrond = station.plattegrond as unknown as Plattegrond;
/** Een helling, zodat elke plek een eigen hoogte heeft. */
const helling = (x: number, z: number) => (x + z) / 1000;
const ik = { x: 0, y: 0, z: 0, hoek: 0 };

test('ook een los geladen stuk stad ligt op de hoogte van de grond, met alles wat erop staat', () => {
  const voegToe = vi.fn(() => () => {});
  const breidUit = vi.fn<(deel: Aanbouw | null) => void>();
  const aanbouw = maakAanbouw({ navigatie: { voegToe }, plattegrond, grond: helling }, () => ({ breidUit }) as unknown as Stad);
  expect(aanbouw.zet(pakUit(noord.grond as unknown as IngepakteGrond) as Grond)).toBe(true);
  for (let i = 0; i < 1e4 && breidUit.mock.lastCall?.[0] === null; i++) aanbouw.ververs(ik, 5);
  const { kaart } = breidUit.mock.lastCall![0]!;
  const stoepen = voltooi(straatStukken(kaart, 'proef')).filter(({ stoep }) => stoep).slice(0, 40).flatMap(({ maak }) => maak());
  expect(stoepen.length).toBeGreaterThan(20);
  for (const { vlak: [[x, z] = [0, 0]], hoogte } of stoepen) expect(hoogte(x, z)).toBeCloseTo(helling(x, z), 5);

  voegToe.mockClear();
  aanbouw.zetSpullen([{ vlak: [[-300, -1000], [-299, -1000], [-299, -999]], van: 0, tot: 3 }]);
  aanbouw.ververs(ik, 5);
  expect(voegToe).toHaveBeenCalledWith({ vloeren: [], hindernissen: [expect.objectContaining({ van: -1.3, tot: 1.7 })] });
});

test('kan het nog niet, dan zegt hij dat', () => {
  const aanbouw = maakAanbouw({ navigatie: { voegToe: vi.fn() }, plattegrond, grond: helling }, () => null);
  expect(aanbouw.zet(null)).toBe(false);
});
