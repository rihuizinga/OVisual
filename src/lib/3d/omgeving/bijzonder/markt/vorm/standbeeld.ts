import type * as THREE from 'three';
import { maakBeeldInStapjes, type Beeld } from '@/lib/3d/personage/beelden';
import { maakGrover } from './grover';
import type { Laag } from './lagen';
import type { Verf } from './typen';
import type { Stap } from './stap';

type Soort = Parameters<typeof maakBeeldInStapjes>[0];
/** Kleiner dan dit zie je van een afstand niet. */
const GROF_M = 0.12;
const klaar = new Map<Soort, Beeld>();
const bezig = new Map<Soort, ReturnType<typeof maakBeeldInStapjes>>();

/** Rekent een stukje verder aan een beeld. Elk beeld ontstaat maar één keer; null zolang het nog niet af is. */
function rekenVerder(soort: Soort): Beeld | null {
  const af = klaar.get(soort);
  if (af) return af;
  const maker = bezig.get(soort) ?? maakBeeldInStapjes(soort);
  bezig.set(soort, maker);
  const { done, value } = maker.next();
  if (!done) return null;
  klaar.set(soort, value);
  bezig.delete(soort);
  return value;
}

/** Bouwstap die een beeld van Personage neerzet, verdeeld over zoveel beelden als nodig. `sier` kleurt wat iemand vasthoudt. */
export const standbeeld = (soort: Soort, plek: THREE.Matrix4, verf: Verf, sier = verf, laag: Laag = 'klein'): Stap => (m) => {
  const beeld = rekenVerder(soort);
  if (!beeld) return true;
  const grover = maakGrover(beeld, GROF_M);
  m.laag('ver', () => m.in(plek, () => m.neem(grover, (hoek) => (grover.sier[hoek] ? sier : verf))));
  m.laag(laag, () => m.in(plek, () => m.neem(beeld, (hoek) => (beeld.sier[hoek] ? sier : verf))));
  return false;
};
