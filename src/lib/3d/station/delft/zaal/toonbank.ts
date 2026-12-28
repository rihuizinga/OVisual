import type { Punt } from '../../../spoor/spoorpad';
import type { Stelsel } from '../../basis/stelsel';
import type { Fietswinkel } from '../../typen';
import { TUSSEN_Y } from '../plan';
import { TOONBANK } from './winkel';

/** Zo ver van het midden van de toonbank staat de fietsenmaker, en aan de andere kant de klant. */
const [ACHTER_M, VOOR_M] = [0.85, 0.95];

/** Waar de fietsenmaker van Fiets & Service staat, voor wie hem neerzet: achter de toonbank, met het gezicht naar de deur. */
export function maakFietswinkel(stelsel: Stelsel, open: () => boolean): Fietswinkel {
  const { plek: [v, u] } = TOONBANK;
  const bij = ([pv, pu]: Punt, graden: number) => {
    const [x, z] = stelsel.naarWereld(pv, pu);
    return { x, y: TUSSEN_Y, z, hoek: stelsel.hoek((graden * Math.PI) / 180) };
  };
  return { open, sta: bij([v, u + ACHTER_M], 0), loket: bij([v, u - VOOR_M], 180) };
}
