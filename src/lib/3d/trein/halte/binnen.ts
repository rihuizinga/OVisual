import type { Ruimte } from '../../wereld/plaats/ruimte';
import type { Bedienbaar, Plaats } from '../../wereld/typen';
import type { TreinZitplek } from '../loopvlakken';
import type { Treinwereld } from '../treinwereld';
import type { TreinPlek } from '../vorm/spoorbocht';

/** Zo ver reikt de knop van de wereld, en zo dicht bij een stoel moet je zijn om te gaan zitten. */
const [REIK_M, STOEL_M] = [7, 2];
/** Zo hoog kun je in een trein staan, vanaf het spoor, en hoe breed hij is. */
const [VLOER_M, DAK_M, HALF_BREED_M] = [0.2, 4.6, 1.4];

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** Ligt deze plek binnen een trein van deze lengte? */
export const isIn = ({ langs, opzij, hoogte }: TreinPlek, lengte: number): boolean =>
  langs > 0 && langs < lengte && Math.abs(opzij) < HALF_BREED_M && hoogte > VLOER_M && hoogte < DAK_M;

/** Plek in de trein, of null voor wie erbuiten is. */
export function inTrein({ lengte, naarTrein }: Pick<Treinwereld, 'lengte' | 'naarTrein'>, plek: Plaats): TreinPlek | null {
  const lokaal = naarTrein(plek);
  return isIn(lokaal, lengte) ? lokaal : null;
}

/** Ligt deze plek buiten de trein, of achter een wand of plafond? Daar hoort de camera niet als jij binnen bent. */
export function isBuiten(trein: Treinwereld, plek: Plaats): boolean {
  const lokaal = inTrein(trein, plek);
  return !lokaal || !trein.vrijBinnen(lokaal);
}

/** Waar een tik van binnenuit op blijft steken: een wand, een ruit, het plafond of een stoel. */
export const treinwanden = (trein: Treinwereld): Ruimte => ({
  dicht: (x, y, z) => isBuiten(trein, { x, y, z }) || trein.inStoel(trein.naarTrein({ x, y, z })),
});

/** De wanden van de trein waar je in bent, of null als je buiten staat. */
export function wandenOm({ mijn }: { mijn: () => { trein: Treinwereld } | null }): Ruimte | null {
  const hier = mijn();
  return hier && treinwanden(hier.trein);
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
