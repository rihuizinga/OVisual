import type { Terreindeel } from '../../../wegen/grond';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn, type Projectie } from '../../spoor/wereld';
import type { Ruimte } from './ruimte';

const CEL_M = 0.5;
/** Hoe hoog een gebouw is weet de kaart niet; zo hoog komt de camera op straat niet. */
const HOOG_M = 9;

/** Vult per rij alle vakjes tussen twee randen van de vorm; gaten tellen vanzelf mee als opening. */
function vulVlak(ringen: readonly Punt[][], straal: number, zet: (i: number, k: number) => void) {
  const rijen = Math.ceil((2 * straal) / CEL_M);
  for (let k = 0; k < rijen; k++) {
    const z = (k + 0.5) * CEL_M - straal;
    const snedes: number[] = [];
    for (const ring of ringen) {
      ring.forEach(([ax, az], n) => {
        const [bx, bz] = ring[(n + 1) % ring.length]!;
        if (az > z !== bz > z) snedes.push(ax + ((z - az) / (bz - az)) * (bx - ax));
      });
    }
    snedes.sort((a, b) => a - b);
    for (let n = 0; n + 1 < snedes.length; n += 2) {
      const tot = Math.min(rijen - 1, Math.floor((snedes[n + 1]! + straal) / CEL_M));
      for (let i = Math.max(0, Math.floor((snedes[n]! + straal) / CEL_M)); i <= tot; i++) zet(i, k);
    }
  }
}

/** Waar gebouwen op de kaart staan, zodat de camera op straat niet door een gevel gaat. `eigen` tekent het station zelf. */
export function maakPanden(terrein: readonly Terreindeel[], naar: Projectie, eigen: readonly Punt[][], straal: number): Ruimte {
  const breed = Math.ceil((2 * straal) / CEL_M);
  const vol = new Uint8Array(Math.ceil((breed * breed) / 8));
  for (const { laag, functie, hoogte, randen } of terrein) {
    if (laag !== 'pand' || functie === 'overkapping' || hoogte !== 0) continue;
    vulVlak(randen.map((rand) => rand.map(([lat, lng]) => naar([lat, lng]))), straal, (i, k) => {
      const n = k * breed + i;
      vol[n >> 3]! |= 1 << (n & 7);
    });
  }
  return {
    dicht(x, y, z) {
      if (y < 0 || y > HOOG_M) return false;
      const [i, k] = [Math.floor((x + straal) / CEL_M), Math.floor((z + straal) / CEL_M)];
      if (i < 0 || k < 0 || i >= breed || k >= breed) return false;
      const n = k * breed + i;
      return (vol[n >> 3]! & (1 << (n & 7))) !== 0 && !eigen.some((vlak) => ligtIn([x, z], vlak));
    },
  };
}
