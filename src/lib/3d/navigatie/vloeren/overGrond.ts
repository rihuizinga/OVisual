import type { Plaats } from '../../wereld/typen';
import type { Looppunten } from '../looppunten';
import type { Werk } from '../werk';
import type { maakRoutezoeker, Vraag, Wensen } from '../zoekRoute';
import type { Zoekwijze } from '../zoektocht';
import { isOpenGrond } from './open';

/**
 * Zoekt eerst alleen over stoepen en wegen. Pas als dat niet lukt, en wie het vraagt dat mag, ook over open grond. Sta je daar al
 * op, bijvoorbeeld na een duw, dan mag het altijd: iedereen moet er weer af kunnen.
 */
export function eerstOpStraat({ opPlek }: Pick<Looppunten, 'opPlek'>, zoek: ReturnType<typeof maakRoutezoeker>) {
  const isOpen = (plek: Plaats) => {
    const punt = opPlek(plek);
    return punt !== null && isOpenGrond(punt.deel);
  };
  return function* (van: Plaats, naar: Plaats, wensen: Wensen, wijze: Zoekwijze): Werk<Plaats[] | null> {
    const metOpen: Vraag = { ...wensen, open: true };
    if (isOpen(van) || (wensen.overGrond && isOpen(naar))) return yield* zoek(van, naar, metOpen, wijze);
    return (yield* zoek(van, naar, wensen, wijze)) ?? (wensen.overGrond ? yield* zoek(van, naar, metOpen, wijze) : null);
  };
}
