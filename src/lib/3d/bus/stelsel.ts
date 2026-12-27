import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../spoor/spoorpad';
import { maakProjectie } from '../spoor/wereld';

/**
 * Een plek op het busstation: `langs` is vooruit in de rijrichting van een bus die langs het perron staat, `opzij` is naar rechts,
 * dus van de rijbaan naar het perron. In meters vanaf het midden.
 */
export interface Busstelsel {
  naar: (langs: number, opzij: number) => Punt;
  terug: (punt: Punt) => { langs: number; opzij: number };
  /** Kijkrichting van de bus; 0 is noord, rechtsom. */
  hoek: number;
}

export function maakBusstelsel(midden: Coordinaat, vooruit: Punt, station: Coordinaat): Busstelsel {
  const [mx, mz] = maakProjectie(station)([midden.lat, midden.lng]);
  const lang = Math.hypot(...vooruit);
  const [vx, vz] = [vooruit[0] / lang, vooruit[1] / lang];
  return {
    naar: (langs, opzij) => [mx + langs * vx - opzij * vz, mz + langs * vz + opzij * vx],
    terug: ([x, z]) => ({ langs: (x - mx) * vx + (z - mz) * vz, opzij: -(x - mx) * vz + (z - mz) * vx }),
    hoek: Math.atan2(vx, -vz),
  };
}
