import { klem } from '@/lib/rekenen/getal';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Omstander } from '../../navigatie';
import { gidsUiterlijk } from '../../personage/werkkleding';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import { draai, werkHoudingBij, type Loopwereld } from '../gang/lopen';
import { maakMedewerker, type Spraak } from '../hulp/medewerker';
import { stap, ver } from '../plek/meten';
import type { Reiziger } from '../typen';

/** Wat de gids nu doet: op een vaste plek staan, met jou meelopen, of niets. */
export type Gidsopdracht = { soort: 'staat'; plek: Stand } | { soort: 'mee' } | null;

interface Opzet {
  nr: number;
  wereld: Loopwereld;
  speler: Omstander;
  teken: (plek: Plaats) => boolean;
  spraak: () => Spraak | undefined;
  /** Weinig beweging: de gids loopt niet, maar staat er steeds weer bij. */
  rustig: boolean;
}

const WIE = 7_603_000;
/** Hier loopt de gids het liefst: schuin voor je, dan zie je die. Anders aan de andere kant, of naast je. */
const NAAST = [[1.4, 1.2], [1.4, -1.2], [0, 1.1], [0, -1.1], [-1.2, 0.5]] as const;
/** Verder dan dit van een vaste plek zie je de gids toch niet staan. */
const ZIE_M = 90;
/** Zo ver raak je de gids kwijt; die komt dan vlak bij je terug. */
const [KWIJT_M, KWIJT_RUSTIG_M] = [24, 5];
/** Is de gids zo dichtbij, dan blijft die staan; pas verder weg loopt die weer mee. */
const [ER_M, WEG_M] = [0.5, 1.6];
/** Loop je zelf niet, dan hoeft de gids niet precies op zijn plek. */
const [STAAT_MS, BIJ_JOU_M] = [0.3, 2.6];
/** Op een fiets of in een auto kan niemand je bijhouden. */
const TE_HARD_MS = 8;
const [WANDEL_MS, HARDST_MS, INHALEN] = [1.5, 7.6, 1.15];
const LIJF_M = 0.3;

/** Een vrije plek schuin voor je of naast je. */
function naastJou({ navigatie }: Loopwereld, { plek }: Omstander, richting: number): Stand | null {
  const ik = { ...plek, hoek: richting };
  for (const [vooruit, opzij] of NAAST) {
    const wil = stap(ik, vooruit, opzij);
    const kan = navigatie.stap(ik, wil.x - ik.x, wil.z - ik.z);
    if (ver(kan, wil) < 0.2 && !navigatie.botst(kan, LIJF_M)) return { ...kan, hoek: Math.atan2(ik.x - kan.x, kan.z - ik.z) };
  }
  return null;
}

/** De stadsgids. Waar die staat en waar die over praat, zegt de rondleiding. */
export function maakGids({ nr, wereld, speler, teken, spraak, rustig }: Opzet) {
  const { navigatie } = wereld;
  const wie = maakMedewerker({
    nr, wie: WIE, dienst: 'gids', uiterlijk: gidsUiterlijk(maakGemengdToeval(29)), wereld, speler, teken, spraak,
  });
  const { r, loper } = wie;
  let opdracht: Gidsopdracht = null;
  let [staat, gaat, richting] = [true, false, 0];

  const hoeHard = () => Math.hypot(speler.vx, speler.vz);

  const doel = () => (opdracht?.soort === 'staat' ? opdracht.plek : naastJou(wereld, speler, richting));

  function verschijn() {
    if (!opdracht || hoeHard() > TE_HARD_MS || !navigatie.vloerBij(speler.plek)) return;
    const plek = doel();
    if (!plek || ver(plek, speler.plek) > ZIE_M || !navigatie.vloerBij(plek)) return;
    [staat, gaat] = [true, false];
    wie.verschijn(plek);
    loper.stop();
  }

  /** Moet de gids uit beeld, om ergens anders weer te verschijnen? */
  function isKwijt(): boolean {
    if (!opdracht) return true;
    const kwijt = rustig ? KWIJT_RUSTIG_M : KWIJT_M;
    if (opdracht.soort === 'mee') return ver(r.loper.plek, speler.plek) > kwijt;
    return ver(opdracht.plek, speler.plek) > ZIE_M || ver(r.loper.plek, opdracht.plek) > kwijt;
  }

  function sta(sec: number, hoek: number) {
    loper.stop();
    draai(r, hoek, sec);
    werkHoudingBij(r, r.loper.plek, sec, wereld);
  }

  function loop(sec: number) {
    const plek = doel();
    const { plek: hier } = r.loper;
    const afstand = plek ? ver(hier, plek) : 0;
    const bijJou = opdracht?.soort === 'mee' && hoeHard() < STAAT_MS && ver(hier, speler.plek) < BIJ_JOU_M;
    staat = rustig || !plek || bijJou || afstand < (staat ? WEG_M : ER_M);
    if (staat || !plek) return sta(sec, Math.atan2(speler.plek.x - hier.x, hier.z - speler.plek.z));
    // Loopt de gids achter, dan iets harder dan jij.
    r.tempo = klem(hoeHard() * (afstand > WEG_M ? INHALEN : 1), WANDEL_MS + Math.min(1.5, afstand / 4), HARDST_MS);
    loper.ververs(sec, plek);
  }

  return {
    r,
    aanwezig: (): readonly Reiziger[] => (r.aanwezig ? [r] : []),
    zet: (nieuw: Gidsopdracht) => void (opdracht = nieuw),
    ververs(sec: number, beeld: Beeld) {
      if (hoeHard() > STAAT_MS) richting = Math.atan2(speler.vx, -speler.vz);
      if (!r.aanwezig) verschijn();
      if (!r.aanwezig) return;
      if (r.aandacht) loper.stop();
      else {
        gaat ||= isKwijt();
        if (gaat) wie.vervaag(sec);
        else loop(sec);
      }
      wie.toon(sec, beeld, gaat);
    },
  };
}

export type Gids = ReturnType<typeof maakGids>;
