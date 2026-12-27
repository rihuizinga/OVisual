import { klem, vloeiend } from '@/lib/rekenen/getal';
import type { Stand } from '../../../wereld/typen';
import { brengHand, type Handstand } from '../hand/inchecken';
import type { Greep } from '../hand/vasthouden';
import { HUID, zetVingers } from '../hand/vingers';
import type { Pose } from '../pose';
import { naarWereld } from '../werk';

/** Een tafel voor iemand die zit, in meters vanaf zijn plek: hoogte boven de vloer, afstand tot de rand, en voor welke arm hij staat. */
export interface Tafel {
  hoog: number;
  rand: number;
  links: boolean;
  rechts: boolean;
}

/** Plek van een stoel en maat van een tafelblad in de trein, zoals in het plan van een trein. */
interface Stoelplek {
  langs: number;
  opzij: number;
  hoogte: number;
  kijk: readonly [langs: number, opzij: number];
}
interface Blad {
  langs: number;
  opzij: number;
  hoogte: number;
  maat: readonly [langs: number, opzij: number, hoog: number];
}

/** Verder weg raken de handen op schoot de tafel niet. */
const VER_M = 0.44;
/** De armen zitten zo ver uit het midden, en zijn zo dik. */
const [ARM_M, ARMDIK_M] = [0.15, 0.06];

/** Zit iemand op deze stoel aan een tafel? `vooruit` is hoe ver iemand van het midden van de stoel naar voren zit. */
export function tafelVoor({ langs, opzij, hoogte, kijk: [kijkt] }: Stoelplek, bladen: readonly Blad[], vooruit = 0): Tafel | undefined {
  if (kijkt === 0) return undefined;
  for (const { langs: hier, opzij: naast, hoogte: hoog, maat: [diep, breed, dik] } of bladen) {
    const rand = (hier - langs) * kijkt - diep / 2 - vooruit;
    if (rand < 0 || rand > VER_M || hoog < hoogte || hoog > hoogte + 1) continue;
    // `opzij` loopt naar rechts als je naar achteren kijkt; wie naar voren kijkt, heeft het andersom.
    const raakt = (kant: -1 | 1) => Math.abs(opzij + kant * kijkt * ARM_M - naast) < breed / 2 + ARMDIK_M;
    const [links, rechts] = [raakt(-1), raakt(1)];
    if (links || rechts) return { hoog: hoog - hoogte + dik / 2, rand, links, rechts };
  }
  return undefined;
}

const HAND: Handstand = { vingers: [-0.42, -0.06, -0.905], palm: [0, -0.998, 0.066] };
const GREEP: Greep = { huid: HUID, diep: 0, langs: 0.09, duim: 0 };
const PLAT = { knokkels: 0.12, toppen: 0.2, duim: 0.1 };
/** Zo ver over de rand ligt het midden van de hand, en zo ver uit het midden van het lijf. */
const [OVER_M, OPZIJ_M] = [0.05, 0.11];
/** De muis van de duim is dikker dan de palm: zoveel komt de palm van het blad. */
const MUIS = 0.013;
const LEGT_S = 0.6;

const [lokaal, wereld, plek] = [new Float32Array(3), { x: 0, y: 0, z: 0 }, new Float64Array(3)];

/** Handen die vrij zijn liggen op tafel in plaats van op schoot; anders gaan ze door het blad. */
export function maakTafelhanden() {
  const uit = [0, 0];
  let [hoog, rand] = [0, 0];
  return {
    /** Hoe ver de hand aan deze kant op tafel ligt. */
    ligt: (kant: -1 | 1) => vloeiend(uit[kant < 0 ? 0 : 1]!),
    volg(tafel: Tafel | undefined, zit: number, sec: number, meteen: boolean) {
      if (tafel) [hoog, rand] = [tafel.hoog, tafel.rand];
      [tafel?.links, tafel?.rechts].forEach((raakt, i) => {
        const wil = raakt && zit > 0.6 ? 1 : 0;
        uit[i] = meteen ? wil : klem(uit[i]! + (wil ? sec : -sec) / LEGT_S);
      });
    },
    /** `vrij` is hoe vrij elke hand is, `tilt` hoe ver de handen van tafel komen bij het praten. Pas nadat het skelet staat. */
    zet(p: Pose, h: Stand, schaal: number, vrij: { links: number; rechts: number }, tilt: (kant: -1 | 1) => number) {
      for (const kant of [-1, 1] as const) {
        const w = this.ligt(kant) * (kant < 0 ? vrij.links : vrij.rechts);
        if (w <= 0) continue;
        lokaal[0] = (kant * OPZIJ_M) / schaal;
        lokaal[1] = (hoog + tilt(kant)) / schaal + MUIS;
        lokaal[2] = -(rand + OVER_M + (kant < 0 ? 0.03 : 0)) / schaal;
        naarWereld(h, lokaal, schaal, wereld);
        [plek[0], plek[1], plek[2]] = [wereld.x, wereld.y, wereld.z];
        zetVingers(p, kant < 0, PLAT, w);
        brengHand(p, kant < 0, w, h.hoek, HAND, GREEP, GREEP.huid, plek);
      }
    },
  };
}
