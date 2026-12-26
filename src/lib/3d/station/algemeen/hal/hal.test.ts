import { expect, test, vi } from 'vitest';
import { ligtIn } from '../../../spoor/wereld';
import { kiesIdentiteit } from '../../identiteit';
import { laad, laadKaart } from '../proef/laad';
import { maakDakvorm } from './dakvorm';

const HAL = { y: 6, v: [-73, 89], u: [-96, -14] } as const;

test('het dak golft, maar blijft overal ruim boven de winkels', () => {
  const [golf, plat] = [maakDakvorm(HAL, 'golf'), maakDakvorm(HAL, 'plat')];
  const hoogtes = Array.from({ length: 170 }, (_, i) => [golf(-76 + i, -96), golf(-76 + i, -55)]).flat();
  expect(Math.min(...hoogtes)).toBeGreaterThan(HAL.y + 5);
  expect(Math.max(...hoogtes) - Math.min(...hoogtes)).toBeGreaterThan(3);
  expect(plat(-70, -20)).toBe(plat(50, -90));
});

test('Utrecht heeft een naam op de gevel; een onbekend station verzint er geen', () => {
  expect(kiesIdentiteit('UT', laadKaart('UT').plattegrond).naam).toBe('Utrecht Centraal');
  expect(kiesIdentiteit('XX', laadKaart('CL').plattegrond).naam).toBeUndefined();
});

test('geen kolom op een trap, in een winkel of op een plek waar iemand gaat staan', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const { station } = laad('UT');
  const hal = station.vloeren.find(({ id }) => id === 'hal')!;
  const y = hal.hoogte(...hal.vlak[0]!);
  // Kolommen zijn het enige dat van de vloer tot aan het dak reikt.
  const kolommen = station.hindernissen.filter(({ van, tot }) => Math.abs(van - y) < 0.1 && tot > y + 5);
  expect(kolommen.length).toBeGreaterThan(30);
  for (const { vlak } of kolommen) {
    const midden = [0, 1].map((as) => vlak.reduce((som, punt) => som + punt[as]!, 0) / vlak.length) as [number, number];
    expect(ligtIn(midden, hal.vlak)).toBe(true);
    for (const gat of hal.gaten!) expect(ligtIn(midden, gat)).toBe(false);
    const naast = station.plekken.filter((plek) => Math.abs(plek.y - y) < 0.1);
    expect(Math.min(...naast.map((plek) => Math.hypot(plek.x - midden[0], plek.z - midden[1])))).toBeGreaterThan(1.2);
  }
  vi.restoreAllMocks();
});
