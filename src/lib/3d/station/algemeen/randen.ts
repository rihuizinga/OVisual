import type { Vloer } from '../../wereld/typen';
import type { Punt } from '../../spoor/spoorpad';
import { ligtBinnen } from '../basis/vlakzoeker';
import type { Vlakvraag } from './vlakvraag';

const STAP_M = 0.5;
const NAAST_M = 0.2;
/** Aan een trap die hier begint, hoort geen hek te staan. */
const TRAP_M = 0.7;

/**
 * De randen van een vloer waar je niet verder kunt: daar hoort een muur of een hek. Waar een andere vloer, trap of lift aansluit
 * blijft het open. Met `kant` -1 kijken we naar binnen, voor de rand van een gat.
 */
export function openRanden({ vlak, hoogte }: Vloer, vraag: Vlakvraag, kant: 1 | -1 = 1): [Punt, Punt][] {
  return vlak.flatMap((a, i): [Punt, Punt][] => {
    const b = vlak[(i + 1) % vlak.length]!;
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (lengte < 0.05) return [];
    const op = (m: number, opzij = 0): Punt => [
      a[0] + ((b[0] - a[0]) * m - (b[1] - a[1]) * opzij) / lengte,
      a[1] + ((b[1] - a[1]) * m + (b[0] - a[0]) * opzij) / lengte,
    ];
    const buiten = (ligtBinnen(op(lengte / 2, 0.02), vlak) ? -NAAST_M : NAAST_M) * kant;
    const delen = Math.max(1, Math.round(lengte / STAP_M));
    const randen: [Punt, Punt][] = [];
    let begin: number | null = null;
    for (let k = 0; k <= delen; k++) {
      const plek = op(((k + 0.5) * lengte) / delen, buiten);
      const dicht = k < delen && !vraag.bij(plek, hoogte(...plek), TRAP_M);
      if (dicht && begin === null) begin = k;
      if (!dicht && begin !== null) {
        randen.push([op((begin * lengte) / delen), op((k * lengte) / delen)]);
        begin = null;
      }
    }
    return randen;
  });
}
