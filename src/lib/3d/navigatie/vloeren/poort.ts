import type { Plaats, Vloer } from '../../wereld/typen';

type Plek = Pick<Plaats, 'x' | 'z'>;

/** Een poortje, gezien vanuit de looprichting. */
export interface Poortmaat {
  x: number;
  z: number;
  /** Looprichting, één meter lang. */
  rx: number;
  rz: number;
  /** Van het midden tot de ingang, en van het midden tot de zijkant. */
  diep: number;
  breed: number;
}

const maten = new WeakMap<Vloer, Poortmaat>();

function meetPoort({ vlak, poort }: Vloer): Poortmaat {
  const [a, b] = poort!.richting;
  const lang = Math.hypot(a, b) || 1;
  const [rx, rz] = [a / lang, b / lang];
  const bereik = (maat: number[]) => [Math.min(...maat), Math.max(...maat)] as const;
  const [l1, l2] = bereik(vlak.map(([x, z]) => x * rx + z * rz));
  const [d1, d2] = bereik(vlak.map(([x, z]) => z * rx - x * rz));
  const [l, d] = [(l1 + l2) / 2, (d1 + d2) / 2];
  return { x: l * rx - d * rz, z: l * rz + d * rx, rx, rz, diep: (l2 - l1) / 2, breed: (d2 - d1) / 2 };
}

export function poortmaat(vloer: Vloer): Poortmaat {
  const maat = maten.get(vloer) ?? meetPoort(vloer);
  maten.set(vloer, maat);
  return maat;
}

/** Hoe ver voorbij het midden, in de looprichting. */
export const voorbij = ({ x, z, rx, rz }: Poortmaat, plek: Plek): number => (plek.x - x) * rx + (plek.z - z) * rz;
/** Hoe ver opzij van het midden. */
export const opzij = ({ x, z, rx, rz }: Poortmaat, plek: Plek): number => (plek.z - z) * rx - (plek.x - x) * rz;

/** Tegen een rood kruis in: over het midden, de verkeerde kant op. Terug naar de kant waar je vandaan kwam mag wel. */
export function tegenPoort(vloer: Vloer | undefined, van: Plek, naar: Plek): boolean {
  if (!vloer?.poort || vloer.poort.beide) return false;
  const maat = poortmaat(vloer);
  return voorbij(maat, van) > 0 && voorbij(maat, naar) <= 0;
}
