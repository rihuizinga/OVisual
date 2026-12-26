import type { Terreindeel } from '../../../wegen/grond';
import type { Punt } from '../../spoor/spoorpad';
import { maakRaster, vulVlak } from '../../spoor/vulVlak';
import { ligtIn, type Projectie } from '../../spoor/wereld';
import type { Ruimte } from './ruimte';

const CEL_M = 0.5;
/** Hoe hoog een gebouw is weet de kaart niet; zo hoog komt de camera op straat niet. */
const HOOG_M = 9;

/** Rechthoek in meters: links, boven, rechts en onder op de kaart. */
export type Gebied = readonly [x1: number, z1: number, x2: number, z2: number];

/** Waar gebouwen op de kaart staan, zodat de camera op straat niet door een gevel gaat. `eigen` tekent het station zelf. */
export function maakPanden(terrein: readonly Terreindeel[], naar: Projectie, eigen: readonly Punt[][], gebied: Gebied): Ruimte {
  const raster = maakRaster(gebied, CEL_M);
  const vol = new Uint8Array(Math.ceil((raster.breed * raster.hoog) / 8));
  for (const { laag, functie, hoogte, randen } of terrein) {
    if (laag !== 'pand' || functie === 'overkapping' || hoogte !== 0) continue;
    vulVlak(randen.map((rand) => rand.map(([lat, lng]) => naar([lat, lng]))), raster, (i, k) => {
      const n = k * raster.breed + i;
      vol[n >> 3]! |= 1 << (n & 7);
    });
  }
  return {
    dicht(x, y, z) {
      if (y < 0 || y > HOOG_M) return false;
      const [i, k] = [Math.floor((x - raster.x) / CEL_M), Math.floor((z - raster.z) / CEL_M)];
      if (i < 0 || k < 0 || i >= raster.breed || k >= raster.hoog) return false;
      const n = k * raster.breed + i;
      return (vol[n >> 3]! & (1 << (n & 7))) !== 0 && !eigen.some((vlak) => ligtIn([x, z], vlak));
    },
  };
}
