import type { Loper, RustigeNavigatie } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import type { Reiziger } from '../typen';

/** Zo ver van de trap ben je er echt naast, en zo ver erboven of eronder op een andere verdieping. */
const [NAAST_TRAP_M, ANDERE_LAAG_M] = [1.2, 1.5];
/** Zo hoog op een trap die niet op de route ligt, ga je eraf. */
const OPGESTAPT_M = 0.12;
const [STAPJE_M, STAPJES] = [0.3, 12];
const RONDOM = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)] as const);

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** Op de roltrap ernaast beland, of de trap voorbijgelopen: dan eerst terug naar het begin ervan. */
export function vindTrapTerug({ loper }: Reiziger, navigatie: RustigeNavigatie): 'op weg' | 'verdwaald' {
  const { plek, route, volgende } = loper;
  const [begin, eind] = [route[volgende - 1], route[volgende]];
  if (!begin || !eind) return 'op weg';
  if (plek.y < Math.min(begin.y, eind.y) - ANDERE_LAAG_M || plek.y > Math.max(begin.y, eind.y) + ANDERE_LAAG_M) return 'verdwaald';
  if (Math.abs(begin.y - eind.y) < 1 || ver(begin, eind) < 1) return 'op weg';
  const vloer = navigatie.vloerBij(plek);
  const [sx, sz] = vloer?.stroom ?? [0, 0];
  const verkeerdeKant = sx * (eind.x - begin.x) + sz * (eind.z - begin.z) < 0;
  const ernaast = !vloer?.trede && vloer?.soort !== 'roltrap' && vloer?.soort !== 'trap' && Math.abs(plek.y - begin.y) < 0.5;
  if (verkeerdeKant || (ernaast && ver(plek, begin) > NAAST_TRAP_M && ver(plek, eind) < ver(begin, eind))) loper.volgende--;
  return 'op weg';
}

/** In de drukte een trap op geduwd die niet op de route ligt? Dan de plek onderaan of bovenaan om er weer af te stappen. */
export function wegVanTrap({ plek, route, volgende }: Loper, navigatie: RustigeNavigatie): Plaats | null {
  const [begin, eind] = [route[volgende - 1], route[volgende]];
  if (!begin || !eind || Math.abs(begin.y - eind.y) > 0.5 || Math.abs(plek.y - begin.y) < OPGESTAPT_M) return null;
  const opTrap = (punt: Plaats) => ['trap', 'roltrap'].includes(navigatie.vloerBij(punt)?.soort ?? '');
  // Begon de route op deze trap, dan loopt iemand er juist af.
  if (opTrap(begin)) return null;
  let hier = plek;
  for (let i = 0; i < STAPJES && opTrap(hier); i++) {
    const kansen = RONDOM.map(([x, z]) => navigatie.stap(hier, x * STAPJE_M, z * STAPJE_M));
    hier = kansen.reduce((beste, kans) => (Math.abs(kans.y - begin.y) < Math.abs(beste.y - begin.y) - 0.001 ? kans : beste), hier);
  }
  return ver(hier, plek) > 0.05 ? hier : null;
}
