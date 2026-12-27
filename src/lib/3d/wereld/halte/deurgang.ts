import type { Treinwereld } from '@/lib/3d/trein/treinwereld';
import type { Plaats } from '../typen';

type Trein = Pick<Treinwereld, 'naarTrein'>;

/** Vanaf hier sta je in de deur, gemeten vanaf het midden van de trein; en zo ver ben je er helemaal uit. */
const [DREMPEL_M, ERUIT_M] = [1, 3.6];
/** Loop je zo ver langs de trein, dan hangt de camera ook achter je op het perron. */
const VOORBIJ_M = 5;

/**
 * De deur waar je net door stapt. De camera komt je dan op zijn gewone afstand na, dwars door de trein: wat ertussen staat valt weg. Anders
 * is de trein van het ene op het andere beeld een dicht blok achter je rug, en schiet de camera tegen je achterhoofd.
 */
export function maakDeurgang() {
  let gang: { trein: Trein; langs: number } | null = null;

  /** Waar je er precies uit gaat, telt; niet welke deur dat is. Ook de deur van de conducteur gaat soms open. */
  function zoek(trein: Trein, ik: Plaats) {
    const { langs, opzij } = trein.naarTrein(ik);
    return Math.abs(opzij) < DREMPEL_M ? null : { trein, langs };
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
    trein: () => gang?.trein ?? null,
  };
}
