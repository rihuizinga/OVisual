import type { Vloer } from '../../wereld/typen';
import type { Punt } from '../../spoor/spoorpad';
import { ligtBinnen } from '../basis/vlakzoeker';

const VAK_M = 12;
/** Twee vloeren met zo weinig hoogteverschil lopen in elkaar over. */
const GELIJK_M = 0.35;

interface Kader {
  vloer: Vloer;
  x: readonly [number, number];
  z: readonly [number, number];
}

export type Vlakvraag = ReturnType<typeof maakVlakvraag>;

/** Snel opzoeken welke vloeren er op een plek liggen, zonder hun gaten mee te tellen als vloer. */
export function maakVlakvraag(vloeren: readonly Vloer[]) {
  const vakken = new Map<number, Kader[]>();
  const vak = (m: number) => Math.floor(m / VAK_M);
  const sleutel = (i: number, k: number) => i * 10_000 + k;
  /** Vloeren met deze plek binnen hun kader; dat scheelt bijna al het rekenen aan lange omtrekken. */
  const vakBij = ([x, z]: Punt) => (vakken.get(sleutel(vak(x), vak(z))) ?? [])
    .filter(({ x: [x0, x1], z: [z0, z1] }) => x >= x0 && x <= x1 && z >= z0 && z <= z1)
    .map(({ vloer }) => vloer);
  const zet = (vloer: Vloer) => {
    const [xs, zs] = [vloer.vlak.map(([x]) => x), vloer.vlak.map(([, z]) => z)];
    const kader: Kader = { vloer, x: [Math.min(...xs), Math.max(...xs)], z: [Math.min(...zs), Math.max(...zs)] };
    for (let i = vak(kader.x[0]); i <= vak(kader.x[1]); i++) {
      for (let k = vak(kader.z[0]); k <= vak(kader.z[1]); k++) {
        const lijst = vakken.get(sleutel(i, k));
        if (lijst) lijst.push(kader);
        else vakken.set(sleutel(i, k), [kader]);
      }
    }
  };
  vloeren.forEach(zet);
  /** Alle vloeren op deze plek, van elke hoogte. */
  const op = (punt: Punt): Vloer[] => vakBij(punt)
    .filter(({ vlak, gaten = [] }) => ligtBinnen(punt, vlak) && !gaten.some((gat) => ligtBinnen(punt, gat)));
  return {
    zet,
    /** Alle vloeren in de buurt van een plek. */
    rond: ([x, z]: Punt): Vloer[] => [...new Set([-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((k) =>
      (vakken.get(sleutel(vak(x) + i, vak(z) + k)) ?? []).map(({ vloer }) => vloer))))],
    op,
    /** Elke vloer op ongeveer deze hoogte die een van de punten raakt, ook als daar al een opening zit. */
    opHoogte(punten: readonly Punt[], y: number): Vloer[] {
      const raak = punten.flatMap((punt) => vakBij(punt)
        .filter(({ vlak, hoogte }) => Math.abs(hoogte(...punt) - y) < GELIJK_M && ligtBinnen(punt, vlak)));
      return [...new Set(raak)];
    },
    /** De vloer op deze plek en ongeveer deze hoogte. */
    bij: (punt: Punt, y: number, marge = GELIJK_M) => op(punt).find(({ hoogte }) => Math.abs(hoogte(...punt) - y) < marge) ?? null,
  };
}
