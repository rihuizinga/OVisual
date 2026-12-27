import type { Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Plaats, Vloersoort } from '@/lib/3d/wereld/typen';

const PLEK: Record<Exclude<Vloersoort, 'perron' | 'deur'>, string> = {
  straat: 'Je staat buiten bij',
  hal: 'Je bent in de hal van',
  gang: 'Je loopt in een gang van',
  trap: 'Je bent op een trap van',
  roltrap: 'Je staat op een roltrap van',
  lift: 'Je bent in een lift van',
  trein: 'Je bent in een trein op',
};

/** Verder van het midden van het station dan dit sta je er niet meer bij. */
const BIJ_STATION_M = 200;

const opsomming = (sporen: readonly string[]) => sporen.join(' en ');

/** Waar je bent in één gewone zin, ook voor wie het beeld niet ziet. Een deur zegt niets nieuws: dan null. */
export function waarBenIk(
  { naam, navigatie, wereld }: Pick<Stationsplaats, 'naam' | 'navigatie' | 'wereld'>, plek: Plaats, inStad: string | null = null,
): string | null {
  const vloer = navigatie.vloerBij(plek);
  if (!vloer || vloer.soort === 'deur') return null;
  const station = `station ${naam}`;
  if (vloer.soort === 'straat' && inStad) return `Je staat ${inStad}.`;
  if (vloer.soort === 'straat' && Math.hypot(plek.x, plek.z) > BIJ_STATION_M) return `Je bent op straat, in de buurt van ${station}.`;
  if (vloer.soort !== 'perron') return `${PLEK[vloer.soort]} ${station}.`;
  const sporen = wereld.perrons.find(({ id }) => id === vloer.id)?.sporen ?? [];
  if (sporen.length === 0) return `Je staat op een perron van ${station}.`;
  return `Je staat op het perron van spoor ${opsomming(sporen)}.`;
}
