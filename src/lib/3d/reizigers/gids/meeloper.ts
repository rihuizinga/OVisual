import type { Omstander } from '../../navigatie';
import type { Uiterlijk } from '../../personage/uiterlijk';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import { draai, werkHoudingBij, type Loopwereld } from '../gang/lopen';
import { maakMedewerker, type Spraak } from '../hulp/medewerker';
import { ver } from '../plek/meten';
import { kijkMee, versnel, wens, type Pijl } from './gang';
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

/** Sta jij stil, dan blijft iemand zo dicht bij zijn plek staan; pas verder weg loopt die weer. */
const [ER_M, WEG_M] = [0.25, 0.9];
/** Loop jij harder dan dit, dan loopt iedereen mee. */
const LOOPT_MS = 0.3;
/** Sta je zo lang stil, dan pas draait iemand zich naar je toe. */
const OMKIJK_S = 1.2;
/** Zo snel volgt je blik de kant waar je echt heen gaat. */
const KIJK_S = 0.6;
/** Zo ver van zijn plek raakt iemand je kwijt; die komt dan bij je terug. */
const [KWIJT_M, KWIJT_RUSTIG_M] = [14, 5];
/** Zo langzaam of snel gaat een gewone pas. */
const WANDEL_MS = 1.2;
/** Kan iemand niet rechtdoor, dan probeert die het schuin; lukt dat zo lang niet, dan verschijnt die opnieuw. */
const [SCHUIN, KOMT_VOORUIT, VAST_S] = [[0, 0.7, 1.4, -0.7, -1.4], 0.6, 1.5] as const;
/** Zo dicht op jou loopt niemand. */
const RUIMTE_M = 0.75;

/** Zet stappen, en om iets heen als dat moet. Dan houdt iemand dezelfde kant aan, in plaats van heen en weer te gaan. */
function maakStapper({ loper }: Reiziger, navigatie: Loopwereld['navigatie']) {
  let langs = 1;
  /** Geeft terug of het lukte. */
  return ([vx, vz]: Pijl, sec: number): boolean => {
    const { plek } = loper;
    const [kant, meters] = [Math.atan2(vx, -vz), Math.hypot(vx, vz) * sec];
    if (meters < 0.001) return true;
    for (const schuin of SCHUIN) {
      const hoek = kant + schuin * langs;
      const na = navigatie.stap(plek, Math.sin(hoek) * meters, -Math.cos(hoek) * meters);
      if (ver(na, plek) < meters * KOMT_VOORUIT) continue;
      if (schuin < 0) langs = -langs;
      loper.plek = na;
      return true;
    }
    return false;
  };
}

/** Iemand die met je meeloopt: in jouw tempo, naar een plek die met jou meebeweegt, zonder zelf een weg te zoeken. */
export function maakMeeloper(mens: Wie, { wereld, speler, teken, spraak, rustig }: Samen) {
  const { navigatie } = wereld;
  const wie = maakMedewerker({ ...mens, wereld, speler, teken, spraak });
  const { r } = wie;
  let zetStap = maakStapper(r, navigatie);
  let [staat, gaat, vast, stil] = [true, false, 0, 0];
  /** Hoe hard iemand wil, en hoe die echt vooruitkomt. */
  let [vaart, echt]: [Pijl, Pijl] = [[0, 0], [0, 0]];

  /** Loop je tegen iemand aan, dan stapt die opzij. */
  function gaOpzij(sec: number) {
    const { plek } = r.loper;
    const [dx, dz] = [plek.x - speler.plek.x, plek.z - speler.plek.z];
    const af = Math.hypot(dx, dz);
    if (rustig || af >= RUIMTE_M || af < 0.01) return;
    const meters = Math.min(RUIMTE_M - af, 3 * sec);
    r.loper.plek = navigatie.stap(plek, (dx / af) * meters, (dz / af) * meters);
  }

  /** Staan blijven of lopen: loop jij, dan loopt iedereen; sta jij, dan loopt iemand nog tot zijn plek. */
  function blijftStaan(afstand: number, met: Pijl): boolean {
    if (rustig) return true;
    return Math.hypot(...met) < LOOPT_MS && afstand < (staat ? WEG_M : ER_M);
  }

  function loop(sec: number, doel: Stand, met: Pijl) {
    const van = r.loper.plek;
    staat = blijftStaan(ver(van, doel), met);
    stil = staat ? stil + sec : 0;
    vaart = versnel(vaart, staat ? [0, 0] : wens([doel.x - van.x, doel.z - van.z], met), sec);
    if (staat) vast = 0;
    if (!staat || Math.hypot(...vaart) > LOOPT_MS) vast = zetStap(vaart, sec) ? 0 : vast + sec;
    r.tempo = Math.max(WANDEL_MS, Math.hypot(...vaart));
    gaOpzij(sec);
    const na = r.loper.plek;
    [r.loper.vx, r.loper.vz] = sec > 0 ? [(na.x - van.x) / sec, (na.z - van.z) / sec] : [0, 0];
    echt = versnel(echt, [r.loper.vx, r.loper.vz], sec, KIJK_S);
    if (stil > OMKIJK_S) draai(r, doel.hoek, sec);
    else r.loper.hoek = kijkMee(r.loper.hoek, echt, sec);
    werkHoudingBij(r, van, sec, wereld);
    // Langs een muur gaat een stap soms half; de benen lopen dan gewoon door.
    if (r.houding.snelheid > 0) r.houding.snelheid = Math.hypot(...echt);
  }

  return {
    r,
    /** Elk beeld. `met` is hoe hard en waarheen jij loopt; zonder doel gaat iemand uit beeld. */
    ververs(sec: number, beeld: Beeld, doel: Stand | null, met: Pijl) {
      if (!r.aanwezig) {
        if (!doel) return;
        [staat, gaat, vast, stil, vaart, echt] = [true, false, 0, 0, [0, 0], [0, 0]];
        wie.verschijn(doel);
        zetStap = maakStapper(r, navigatie);
      }
      if (!r.aandacht) {
        gaat ||= !doel || vast > VAST_S || ver(r.loper.plek, doel) > (rustig ? KWIJT_RUSTIG_M : KWIJT_M);
        if (gaat) wie.vervaag(sec);
        else loop(sec, doel!, met);
      }
      wie.toon(sec, beeld, gaat);
    },
  };
}
