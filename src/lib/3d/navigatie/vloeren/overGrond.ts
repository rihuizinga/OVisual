import type { Plaats } from '../../wereld/typen';
import type { Looppunten } from '../looppunten';
import type { Werk } from '../werk';
import type { maakRoutezoeker, Vraag, Wensen } from '../zoekRoute';
import type { Zoekwijze } from '../zoektocht';
import { isOpenGrond } from './open';

const lengte = (route: readonly Plaats[]) =>
  route.slice(1).reduce((som, { x, z }, i) => som + Math.hypot(x - route[i]!.x, z - route[i]!.z), 0);

/**
 * Zoekt eerst alleen over stoepen en wegen. Pas als dat niet lukt of te ver om is, en wie het vraagt dat mag, ook over open grond.
 * Sta je daar al op, bijvoorbeeld na een duw, dan mag het altijd: iedereen moet er weer af kunnen.
 */
export function eerstOpStraat({ opPlek }: Pick<Looppunten, 'opPlek'>, zoek: ReturnType<typeof maakRoutezoeker>) {
  const isOpen = (plek: Plaats) => {
    const punt = opPlek(plek);
    return punt !== null && isOpenGrond(punt.deel);
  };
  return function* (van: Plaats, naar: Plaats, wensen: Wensen, wijze: Zoekwijze): Werk<Plaats[] | null> {
    const metOpen: Vraag = { ...wensen, open: true };
    if (isOpen(van) || (wensen.overGrond && isOpen(naar))) return yield* zoek(van, naar, metOpen, wijze);
    const opStraat = yield* zoek(van, naar, wensen, wijze);
    if (!wensen.overGrond || (opStraat && lengte(opStraat) <= (wensen.hoogstens ?? Infinity))) return opStraat;
    return (yield* zoek(van, naar, metOpen, wijze)) ?? opStraat;
  };
}
