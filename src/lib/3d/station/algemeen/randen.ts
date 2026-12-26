import type { Vloer } from '../../wereld/typen';
import type { Punt } from '../../spoor/spoorpad';
import { ligtBinnen } from '../basis/vlakzoeker';
import type { Vlakvraag } from './vlakvraag';

const STAP_M = 0.5;
const NAAST_M = 0.2;
/** Aan een trap die hier begint, hoort geen hek te staan. */
const TRAP_M = 0.7;

/** Waar gaat een dichte rand over in een open rand? Op een paar centimeter precies, zodat er in een hoek geen kier blijft. */
function zoekOvergang(dicht: (m: number) => boolean, binnen: number, buiten: number): number {
  let [toe, open] = [binnen, buiten];
  for (let i = 0; i < 4; i++) {
    const midden = (toe + open) / 2;
    if (dicht(midden)) toe = midden;
    else open = midden;
  }
  return open;
}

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
    const dicht = (m: number) => {
      const plek = op(m, buiten);
      return !vraag.bij(plek, hoogte(...plek), TRAP_M);
    };
    let [vorige, begin]: [number, number | null] = [0, null];
    for (let k = 0; k <= delen; k++) {
      const hier = k < delen ? ((k + 0.5) * lengte) / delen : lengte;
      const isDicht = k < delen ? dicht(hier) : begin !== null;
      if (isDicht && begin === null) begin = k === 0 ? 0 : zoekOvergang(dicht, hier, vorige);
      if (begin !== null && (!isDicht || k === delen)) {
        randen.push([op(begin), op(isDicht ? lengte : zoekOvergang(dicht, vorige, hier))]);
        begin = null;
      }
      vorige = hier;
    }
    return randen;
  });
}
