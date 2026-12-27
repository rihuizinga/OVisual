import { klem } from '@/lib/rekenen/getal';
import type { Plaats } from '../../../wereld/typen';
import type { Binnenkaart } from '../binnenkaart';
import { ver, volgendePlek, zetStap, type Ganger } from '../gang';

/** Zo dicht voor de speler blijft hij staan, en zo lang voor hij er toch langs gaat. */
const [RUIM_M, GEDULD_S] = [0.6, 4];
/** Met weinig beweging loopt hij niet, maar vervaagt hij en staat dan verderop. */
const VERVAAG_S = 0.45;

/** Zet de conducteur een stap verder over de vloer, of laat hem met weinig beweging vervagen. */
export function maakBenen(wie: Ganger, { navigatie }: Binnenkaart, langs: () => void) {
  let [wacht, dringt, vervaagt] = [0, false, 0];
  const hoogte = (plek: Plaats) => navigatie.vloerBij(plek)?.hoogte(plek.x, plek.z) ?? plek.y;
  function vervaag(sec: number) {
    vervaagt += sec;
    if (vervaagt < VERVAAG_S) return;
    wie.plek = wie.weg.at(-1)!;
    wie.weg = [];
  }
  return {
    zichtbaar: () => 1 - klem(vervaagt / VERVAAG_S),
    /** Geeft waar als hij er een weg naartoe heeft. */
    ga(naar: Plaats): boolean {
      const route = navigatie.vloerBij(naar) && navigatie.route(wie.plek, naar);
      if (!route) return false;
      [wie.weg, wacht, dringt] = [route.slice(1), 0, false];
      return true;
    },
    /** Eén beeld lopen. `ik` is de speler, voor wie hij wacht. */
    loop(sec: number, ik: Plaats | null, rustig: boolean) {
      if (rustig) return vervaag(sec);
      const stap = volgendePlek(wie, sec);
      if (ik && !dringt && ver(ik, stap.naar) < RUIM_M && ver(ik, stap.naar) < ver(ik, wie.plek)) {
        if (wacht === 0) langs();
        wacht += sec;
        dringt = wacht > GEDULD_S;
        return;
      }
      zetStap(wie, stap, sec, hoogte);
    },
    sta: (sec: number) => void (vervaagt = Math.max(0, Math.min(VERVAAG_S, vervaagt) - sec)),
  };
}

export type Benen = ReturnType<typeof maakBenen>;
