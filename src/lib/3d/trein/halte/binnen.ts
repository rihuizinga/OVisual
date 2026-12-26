import type { Bedienbaar, Plaats } from '../../wereld/typen';
import type { TreinZitplek } from '../loopvlakken';
import type { Treinwereld } from '../treinwereld';
import type { TreinPlek } from '../vorm/spoorbocht';

/** Zo ver reikt de knop van de wereld, en zo dicht bij een stoel moet je zijn om te gaan zitten. */
const [REIK_M, STOEL_M] = [7, 2];
/** Zo hoog kun je in een trein staan, vanaf het spoor, en hoe breed hij is. */
const [VLOER_M, DAK_M, HALF_BREED_M] = [0.2, 4.6, 1.4];
/** Vrije hoogte boven de vloer waar je staat; een schatting die ook voor een dubbeldekker klopt. */
const PLAFOND_M = 1.9;
/** Binnenkant van de zijwand. */
const WAND_M = 1.3;

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** Ligt deze plek binnen een trein van deze lengte? */
export const isIn = ({ langs, opzij, hoogte }: TreinPlek, lengte: number): boolean =>
  langs > 0 && langs < lengte && Math.abs(opzij) < HALF_BREED_M && hoogte > VLOER_M && hoogte < DAK_M;

/** Plek in de trein, of null voor wie erbuiten is. */
export function inTrein({ lengte, naarTrein }: Treinwereld, plek: Plaats): TreinPlek | null {
  const lokaal = naarTrein(plek);
  return isIn(lokaal, lengte) ? lokaal : null;
}

/** Ligt deze plek buiten de trein waar de speler in is? Daar hoort de camera niet. */
export function isBuiten(trein: Treinwereld, ik: Plaats, plek: Plaats): boolean {
  const lokaal = inTrein(trein, plek);
  return !lokaal || Math.abs(lokaal.opzij) > WAND_M || plek.y > ik.y + PLAFOND_M;
}

/** Knoppen, bakjes en tafeltjes in handbereik. */
export function spullenBij(trein: Treinwereld, ik: Plaats): Bedienbaar[] {
  const { langs } = trein.naarTrein(ik);
  if (langs < -REIK_M || langs > trein.lengte + REIK_M) return [];
  return trein.bedienbaar.filter(({ plek }) => ver(plek(), ik) < REIK_M);
}

/** Stoelen vlak bij je op dezelfde verdieping; de dichtstbijzijnde eerst. */
export const stoelenBij = (zitplekken: readonly TreinZitplek[], ik: Plaats): TreinZitplek[] =>
  zitplekken.filter((stoel) => ver(stoel, ik) < STOEL_M && Math.abs(stoel.y - ik.y) < 1).sort((a, b) => ver(a, ik) - ver(b, ik));
