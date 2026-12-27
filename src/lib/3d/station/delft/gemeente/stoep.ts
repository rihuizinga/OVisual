import type { Straathoogte } from '../../../omgeving/straat/hoogte/straathoogte';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos, kanten } from '../../basis/vormen';
import { DORPEL, GLAS, GOOT, RECHT, ZAK } from './plan';

/** Een haar boven de straat of de vloer, zodat ze niet door elkaar flikkeren. */
const OP_M = 0.02;

/** Eén dwarsdoorsnede van de stoep: hoogte bij de straat, en bij het glas. */
export interface Doorsnede {
  buiten: number;
  /** Bij het glas nooit boven de vloer van de hal, want dan zit er stoep voor het raam. */
  binnen: number;
}

/** Hoogte van de stoep bij elke stijl van de gevel. */
export function meetStoep(naarWereld: (v: number, u: number) => readonly [number, number], straat: Straathoogte): Doorsnede[] {
  return GOOT.map(([v, u]) => {
    const buiten = straat(...naarWereld(v, u));
    return { buiten, binnen: Math.min(ZAK, buiten) };
  });
}

/** De stoep voor het glas, van de straat tot de voet van de gevel, met een stenen voet waar de straat lager ligt dan de hal. */
export function legGoot(plaats: Bouwplaats, straat: Straathoogte) {
  const stoep = meetStoep(plaats.stelsel.naarWereld, straat);
  // Is de straat vlak, dan is één stuk per rechte gevel genoeg; anders volgt hij de helling per ruit.
  const vlak = stoep.every(({ buiten }) => buiten === stoep[0]!.buiten);
  const stukken = vlak ? RECHT : GLAS.slice(1).map((_, i) => [i, i + 1] as const);
  for (const [van, tot] of stukken) {
    const [a, b, c, d] = [GLAS[van]!, GLAS[tot]!, GOOT[tot]!, GOOT[van]!];
    const [begin, eind] = [stoep[van]!, stoep[tot]!];
    plaats.vlak('beton').vierhoek(
      [
        [a[0], begin.binnen + OP_M, a[1]], [b[0], eind.binnen + OP_M, b[1]],
        [c[0], eind.buiten + OP_M, c[1]], [d[0], begin.buiten + OP_M, d[1]],
      ],
      [[0, a[1]], [0, b[1]], [2, c[1]], [2, d[1]]],
    );
    if (begin.binnen < ZAK || eind.binnen < ZAK) {
      plaats.vlak('beton').vierhoek(
        [[a[0], ZAK, a[1]], [b[0], ZAK, b[1]], [b[0], eind.binnen, b[1]], [a[0], begin.binnen, a[1]]],
        [[0, a[1]], [0, b[1]], [ZAK - eind.binnen, b[1]], [ZAK - begin.binnen, a[1]]],
      );
    }
  }
  for (const kant of [0, GLAS.length - 1]) {
    const [[v, u], [w], { buiten, binnen }] = [GLAS[kant]!, GOOT[kant]!, stoep[kant]!];
    plaats.lak(kanten(doos([v - w, 0.05 + buiten - binnen, 0.1], [(v + w) / 2, binnen, u], DORPEL), [2, kant ? 5 : 4]));
  }
  // Hier loop je niet: de rand is te steil en erachter staat het glas.
  plaats.hindernis([...GLAS, ...GOOT.toReversed()], Math.min(...stoep.map(({ binnen }) => binnen)), 1);
}
