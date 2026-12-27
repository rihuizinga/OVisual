import { inTrein } from '@/lib/3d/trein/halte/binnen';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import type { Treinwereld } from '@/lib/3d/trein/treinwereld';
import type { Plaats } from '../typen';

type Trein = Pick<Treinwereld, 'naarTrein' | 'naarWereld' | 'hoekInWereld' | 'deurstaten' | 'kant' | 'lengte' | 'vrijBinnen'>;

/** Vanaf hier sta je in de deur, gemeten vanaf het midden van de trein; en zo ver ben je er helemaal uit. */
const [DREMPEL_M, ERUIT_M] = [1, 3.6];
/** Loop je zo ver langs de trein, dan kijkt de camera niet meer door de deur. */
const VOORBIJ_M = 1.3;
/** De wand van de trein, en de opening van de deur daarin. */
const WAND_M = { van: 1.2, tot: 1.5 };
const [HALVE_DEUR_M, DEUR_HOOG_M] = [0.6, 2];

/**
 * De open deur waar je net door stapt. De camera kijkt je dan door die deur na, van binnen naar buiten. Anders is de trein van het ene op
 * het andere beeld een dicht blok achter je rug, en schiet de camera tegen je achterhoofd.
 */
export function maakDeurgang() {
  let gang: { trein: Trein; langs: number; vloer: number } | null = null;

  function zoek(trein: Trein, ik: Plaats) {
    if (Math.abs(trein.naarTrein(ik).opzij) < DREMPEL_M) return null;
    const deur = dichtsteDeur(trein as Treinwereld, ik);
    if (!deur) return null;
    const { langs, hoogte } = trein.naarTrein(deur.plaats);
    return { trein, langs, vloer: hoogte };
  }

  function isEruit({ trein, langs }: NonNullable<typeof gang>, ik: Plaats): boolean {
    const plek = trein.naarTrein(ik);
    return Math.abs(plek.opzij) > ERUIT_M || Math.abs(plek.langs - langs) > VOORBIJ_M;
  }

  return {
    /** Elk beeld, met de trein waar je in bent. */
    volg(mijn: Trein | null, ik: Plaats) {
      if (mijn) gang = zoek(mijn, ik);
      else if (gang && isEruit(gang, ik)) gang = null;
    },
    open: () => gang !== null,
    /** Zit hier iets van de trein in de weg? Null als je niet door een deur stapt. */
    dicht(plek: Plaats): boolean | null {
      if (!gang) return null;
      const { trein, langs, vloer } = gang;
      const lokaal = trein.naarTrein(plek);
      const opzij = Math.abs(lokaal.opzij);
      if (opzij > WAND_M.tot) return false;
      const inDeur = lokaal.opzij * (trein.kant ?? 0) > 0 && Math.abs(lokaal.langs - langs) < HALVE_DEUR_M
        && lokaal.hoogte > vloer && lokaal.hoogte < vloer + DEUR_HOOG_M;
      if (opzij > WAND_M.van) return !inDeur;
      return inTrein(trein as Treinwereld, plek) === null || !trein.vrijBinnen(lokaal);
    },
  };
}
