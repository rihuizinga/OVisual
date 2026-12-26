import type { Stationsplek } from '../../station/typen';
import type { Plaats } from '../../wereld/typen';
import { ver } from './meten';

/** Op een lang perron staat bijna iedereen in de buurt van de trap. */
const [BIJ_TRAP_M, VER_VAN_TRAP_M] = [22, 90];
/** Zo ver om je heen is het drukst; verderop is altijd nog een enkeling. */
const [OM_JE_HEEN_M, VERDEROP] = [38, 0.08];

/** Over de grond gemeten: het perron onder je telt mee, want daar kom je misschien zo. */
export const verOverDeGrond = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** Hoe graag iemand ergens staat: bij de trap, en vooral waar de speler er iets aan heeft. */
export function maakVoorkeur(plekken: readonly Stationsplek[], ik: () => Plaats) {
  const trappen = plekken.filter(({ soort }) => soort === 'trap' || soort === 'roltrap');
  const omJeHeen = (plek: Plaats) => VERDEROP + Math.exp(-((verOverDeGrond(plek, ik()) / OM_JE_HEEN_M) ** 2));
  const bijTrap = (plek: Plaats) => Math.exp(-Math.min(...trappen.map((trap) => ver(trap, plek)), VER_VAN_TRAP_M) / BIJ_TRAP_M);
  return { omJeHeen, gewicht: (plek: Plaats) => omJeHeen(plek) * bijTrap(plek) };
}
