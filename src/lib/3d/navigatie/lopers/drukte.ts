import type { Plaats } from '../../wereld/typen';
import type { Liftrit } from './liftrit';

/** Iemand om rekening mee te houden: een andere reiziger of de speler. */
export interface Omstander {
  plek: Plaats;
  /** Snelheid in meters per seconde. */
  vx: number;
  vz: number;
  straal?: number;
  /** Bezig met een lift: zo laten anderen eerst uitstappen. */
  lift?: Liftrit | null;
}

const VAK_M = 2.5;
const VERDIEPING_M = 1.5;

export interface Drukte {
  /** Zet iedereen op zijn plek van nu; doe dit één keer per beeld. */
  zet: (iedereen: readonly Omstander[]) => void;
  /** Iedereen op dezelfde verdieping binnen `ver` meter. */
  rond: (plek: Plaats, ver: number, bezoek: (ander: Omstander) => void) => void;
}

const sleutel = (ix: number, iz: number) => (ix + 32768) * 65536 + iz + 32768;

/** Vindt buren zonder iedereen met iedereen te vergelijken. */
export function maakDrukte(): Drukte {
  const vakken = new Map<number, Omstander[]>();
  return {
    zet(iedereen) {
      for (const [plek, lijst] of vakken) {
        if (lijst.length === 0) vakken.delete(plek);
        else lijst.length = 0;
      }
      for (const ander of iedereen) {
        const plek = sleutel(Math.floor(ander.plek.x / VAK_M), Math.floor(ander.plek.z / VAK_M));
        const lijst = vakken.get(plek);
        if (lijst) lijst.push(ander);
        else vakken.set(plek, [ander]);
      }
    },
    rond({ x, y, z }, ver, bezoek) {
      const [ix, iz] = [Math.floor(x / VAK_M), Math.floor(z / VAK_M)];
      const n = Math.ceil(ver / VAK_M);
      for (let dx = -n; dx <= n; dx++) {
        for (let dz = -n; dz <= n; dz++) {
          for (const ander of vakken.get(sleutel(ix + dx, iz + dz)) ?? []) {
            const { plek } = ander;
            if (Math.abs(plek.y - y) < VERDIEPING_M && (plek.x - x) ** 2 + (plek.z - z) ** 2 < ver * ver) bezoek(ander);
          }
        }
      }
    },
  };
}
