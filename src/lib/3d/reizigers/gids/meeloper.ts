import type { Omstander } from '../../navigatie';
import type { Uiterlijk } from '../../personage/uiterlijk';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import { draai, werkHoudingBij, type Loopwereld } from '../gang/lopen';
import { maakMedewerker, type Spraak } from '../hulp/medewerker';
import { ver } from '../plek/meten';
import type { Reiziger } from '../typen';

export interface Samen {
  wereld: Loopwereld;
  speler: Omstander;
  teken: (plek: Plaats) => boolean;
  spraak: () => Spraak | undefined;
  /** Weinig beweging: niemand loopt, maar iedereen staat er steeds weer bij. */
  rustig: boolean;
}

interface Wie {
  nr: number;
  wie: number;
  dienst?: NonNullable<Reiziger['dienst']>;
  uiterlijk: Uiterlijk;
}

/** Is iemand zo dicht bij zijn plek, dan blijft die staan; pas verder weg loopt die weer. */
const [ER_M, WEG_M] = [0.25, 0.9];
/** Zo ver van zijn plek raakt iemand je kwijt; die komt dan bij je terug. */
const [KWIJT_M, KWIJT_RUSTIG_M] = [14, 5];
/** Sneller dan dit loopt niemand; per meter achterstand gaat het wat harder. */
const [WANDEL_MS, HARDST_MS, PER_M] = [1.2, 9, 1.8];
/** Kan iemand niet rechtdoor, dan probeert die het schuin; lukt dat zo lang niet, dan verschijnt die opnieuw. */
const [SCHUIN, KOMT_VOORUIT, VAST_S] = [[0, 0.7, -0.7, 1.4, -1.4], 0.6, 1.5] as const;
/** Zo dicht op jou loopt niemand. */
const RUIMTE_M = 0.75;

/** Iemand die met je meeloopt: recht op een plek af die met jou meebeweegt, zonder zelf een weg te zoeken. */
export function maakMeeloper(mens: Wie, { wereld, speler, teken, spraak, rustig }: Samen) {
  const { navigatie } = wereld;
  const wie = maakMedewerker({ ...mens, wereld, speler, teken, spraak });
  const { r } = wie;
  let [staat, gaat, vast] = [true, false, 0];

  function zetStap(naar: Plaats, meters: number): boolean {
    const { plek } = r.loper;
    const kant = Math.atan2(naar.x - plek.x, plek.z - naar.z);
    for (const schuin of SCHUIN) {
      const hoek = kant + schuin;
      const na = navigatie.stap(plek, Math.sin(hoek) * meters, -Math.cos(hoek) * meters);
      if (ver(na, plek) < meters * KOMT_VOORUIT) continue;
      r.loper.plek = na;
      return true;
    }
    return false;
  }

  /** Loop je tegen iemand aan, dan stapt die opzij. */
  function gaOpzij(sec: number) {
    const { plek } = r.loper;
    const [dx, dz] = [plek.x - speler.plek.x, plek.z - speler.plek.z];
    const af = Math.hypot(dx, dz);
    if (rustig || af >= RUIMTE_M || af < 0.01) return;
    const meters = Math.min(RUIMTE_M - af, 3 * sec);
    r.loper.plek = navigatie.stap(plek, (dx / af) * meters, (dz / af) * meters);
  }

  function loop(sec: number, doel: Stand, vaart: number) {
    const van = r.loper.plek;
    const afstand = ver(van, doel);
    staat = rustig || afstand < (staat ? WEG_M : ER_M);
    if (staat) [vast, r.tempo] = [0, WANDEL_MS];
    else {
      const hard = Math.min(HARDST_MS, Math.max(WANDEL_MS, vaart * 0.9 + afstand * PER_M));
      vast = zetStap(doel, Math.min(hard * sec, afstand)) ? 0 : vast + sec;
      r.tempo = hard;
    }
    gaOpzij(sec);
    const na = r.loper.plek;
    [r.loper.vx, r.loper.vz] = sec > 0 ? [(na.x - van.x) / sec, (na.z - van.z) / sec] : [0, 0];
    draai(r, staat ? doel.hoek : Math.atan2(doel.x - van.x, van.z - doel.z), sec);
    werkHoudingBij(r, van, sec, wereld);
  }

  return {
    r,
    /** Elk beeld. `vaart` is hoe hard het doel zelf gaat; zonder doel gaat iemand uit beeld. */
    ververs(sec: number, beeld: Beeld, doel: Stand | null, vaart: number) {
      if (!r.aanwezig) {
        if (!doel) return;
        [staat, gaat, vast] = [true, false, 0];
        wie.verschijn(doel);
      }
      if (!r.aandacht) {
        gaat ||= !doel || vast > VAST_S || ver(r.loper.plek, doel) > (rustig ? KWIJT_RUSTIG_M : KWIJT_M);
        if (gaat) wie.vervaag(sec);
        else loop(sec, doel!, vaart);
      }
      wie.toon(sec, beeld, gaat);
    },
  };
}
