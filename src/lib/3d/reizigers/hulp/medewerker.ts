import { beginRoute, type Omstander } from '../../navigatie';
import type { Uiterlijk } from '../../personage/uiterlijk';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import { laatGaan, letOp } from '../gang/aandacht';
import { werkHoudingBij, type Loopwereld } from '../gang/lopen';
import { maakReiziger } from '../reiziger';
import type { Reiziger } from '../typen';
import { maakToeloper } from './toelopen';

/** In zoveel tellen komt iemand in beeld of gaat die eruit. */
const VLOEI_S = 0.5;

export interface Spraak {
  /** Zegt iets tegen jou, boven iemands hoofd. */
  zegJou: (r: Reiziger, tekst: string) => void;
  /** Jij en het beeld kijken naar wie je aanspreekt; null als dat voorbij is. */
  kijkNaar: (r: Reiziger | null) => void;
}

export interface Medewerkeropzet {
  nr: number;
  wie: number;
  /** Zonder dienst is het een gewone reiziger, zoals wie met de stadsgids meeloopt. */
  dienst?: NonNullable<Reiziger['dienst']>;
  uiterlijk: Uiterlijk;
  wereld: Loopwereld;
  speler: Omstander;
  teken: (plek: Plaats) => boolean;
  spraak: () => Spraak | undefined;
}

/** Iemand die naar je toe komt: verschijnt, kijkt je aan, zegt iets en gaat weer. */
export function maakMedewerker({ nr, wie, dienst, uiterlijk, wereld, speler, teken, spraak }: Medewerkeropzet) {
  const r: Reiziger = Object.assign(maakReiziger(nr), { wie, uiterlijk, ...(dienst && { dienst }) });
  let zichtbaar = 0;
  let thuis: Stand | null = null;
  return {
    r,
    loper: maakToeloper(r, wereld, speler),
    /** Waar die vandaan kwam. */
    thuis: () => thuis!,
    verschijn(plek: Stand) {
      const { x, y, z, hoek } = plek;
      Object.assign(r, { aanwezig: true, loper: beginRoute(plek, [plek], r.tempo, hoek), fase: 'is er', gebaar: 'staan', aandacht: null });
      r.houding = { x, y, z, hoek, gebaar: 'staan', snelheid: 0 };
      [thuis, zichtbaar] = [plek, teken(plek) ? 0 : 1];
    },
    roep: (tekst: string) => spraak()?.zegJou(r, tekst),
    kijkAan(gebaar: 'praten' | 'luisteren', gezicht: 'blij' | 'neutraal' = 'neutraal') {
      r.aandacht = { voor: speler.plek, gebaar, gezicht };
    },
    /** Jullie staan tegenover elkaar: het beeld komt erbij. */
    inBeeld: () => spraak()?.kijkNaar(r),
    laatLos() {
      spraak()?.kijkNaar(null);
      laatGaan([r]);
    },
    /** Gaat uit beeld; geeft waar als die weg is. */
    vervaag(sec: number): boolean {
      zichtbaar = Math.max(0, zichtbaar - sec / VLOEI_S);
      if (zichtbaar === 0) r.aanwezig = false;
      return zichtbaar === 0;
    },
    /** Na het lopen, elk beeld. */
    toon(sec: number, beeld: Beeld, gaat: boolean) {
      if (!gaat) zichtbaar = Math.min(1, zichtbaar + sec / VLOEI_S);
      if (r.aandacht) {
        letOp([r], sec);
        werkHoudingBij(r, r.loper.plek, sec, wereld);
      }
      if (zichtbaar < 1) r.houding.zichtbaar = zichtbaar;
      else delete r.houding.zichtbaar;
      beeld.zet(r, sec, teken(r.houding));
    },
  };
}

export type Medewerker = ReturnType<typeof maakMedewerker>;
