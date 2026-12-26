import { afterAll, expect, it, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { bouwStationswereld } from '../../station/bouwStationswereld';
import kaart from '../../station/delft/testkaart.json';
import type { Vloer } from '../../wereld/typen';
import { beginRoute, maakNavigatie, volgRoute } from '../index';
import { vierkant } from './hulp';

const HZ = 20;

afterAll(() => vi.restoreAllMocks());

/** Hier kwam in een volle hal iemand vast te staan: net uit het ene poortje, een centimeter van de hoek van het dichte ernaast. */
it.each([[20.9752, -90.5518], [20.98, -90.56]])('komt weg van %f, %f, tegen de hoek van een dicht poortje in Delft', (x, z) => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { algemeen: true, poortjesDicht: true })!;
  const navigatie = maakNavigatie(station);
  const van = { x, y: 0, z };
  const loper = beginRoute(van, [van, { x: 22.4, y: 0, z: -91.44 }, { x: 25, y: 0, z: -92 }]);
  for (let i = 0; i < 2 * HZ; i++) {
    volgRoute(navigatie, loper, 1 / HZ);
    expect(navigatie.vloerBij(loper.plek)?.id).toBe('hal');
  }
  expect(Math.hypot(loper.plek.x - x, loper.plek.z - z)).toBeGreaterThan(1);
  station.opruimen();
});

it('blijft ook van een centimeter afstand op de vloer, welke kant je ook op duwt', () => {
  const hal: Vloer = { id: 'hal', soort: 'hal', vlak: vierkant(-8, -8, 8, 8), hoogte: () => 0 };
  const rand = maakNavigatie({ vloeren: [hal] });
  for (let hoek = 0; hoek < Math.PI * 2; hoek += 0.2) {
    let plek = { x: 7.995, y: 0, z: 2 };
    for (let i = 0; i < 60; i++) plek = rand.stap(plek, Math.sin(hoek) * 0.07, Math.cos(hoek) * 0.07);
    expect(rand.vloerBij(plek)?.id).toBe('hal');
  }
});
