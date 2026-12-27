import { maakSpoorruimte } from '../../../navigatie/vloeren/spoorruimte';
import type { Werk } from '../../../navigatie/werk';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import type { Identiteit } from '../../identiteit';
import { hangGevelnaam } from '../hal/gevel';
import type { Stationskaart } from '../meetKaart';
import type { Vlakvraag } from '../vlakvraag';
import { legRuitendak, zetBoomkolommen } from './dak';
import { maakDeuren, zoekKolommen, type Kopgebouw } from './gebouw';
import { bouwVoorhuis } from './voorhuis';
import { maakGlaswanden, zetGlaswand } from './wanden';

/** Een pad telt als doorgang als het van zo ver buiten tot zo ver binnen de wand loopt. */
const [BUITEN_M, BINNEN_M] = [1.5, 2];
const DEUR_BREED_M = 4.4;
const SAMEN_M = 4;
const VAN_SPOOR_M = 2.6;
const RUIM_M = 1;
/** Voor en achter de poortjes staat geen kolom. */
const BIJ_POORT_M = 7;
/** Halve breedte van de ruimte die een trein in de wand nodig heeft. */
const NAAST_SPOOR_M = 2.4;

/** Waar een omtrek of lijn een wand kruist, gemeten langs die wand. `as` is 0 voor een wand langs de sporen, 1 voor dwars. */
function snijd(lijn: readonly Punt[], waar: number, as: 0 | 1, rond = true): number[] {
  const langs = as === 0 ? 1 : 0;
  return lijn.flatMap((a, i) => {
    const b = lijn[i + 1] ?? (rond ? lijn[0]! : a);
    return (a[as] > waar) === (b[as] > waar) ? [] : [a[langs] + ((b[langs] - a[langs]) * (waar - a[as])) / (b[as] - a[as])];
  });
}

/** Waar straat en hal volgens de kaart door een wand heen op elkaar aansluiten. `as` is 0 voor een wand langs de sporen, 1 voor dwars. */
export function zoekPaden({ vloeren, stelsel }: Bouwplaats, wand: number, naarBuiten: 1 | -1, as: 0 | 1 = 0): [number, number][] {
  return vloeren.filter(({ soort }) => soort === 'straat').flatMap(({ vlak }): [number, number][] => {
    const hier = vlak.map((punt) => stelsel.naarLokaal(punt));
    const [buiten, binnen] = [snijd(hier, wand + naarBuiten * BUITEN_M, as), snijd(hier, wand - naarBuiten * BINNEN_M, as)];
    return buiten.length && binnen.length ? [[Math.min(...buiten), Math.max(...buiten)]] : [];
  });
}

/** Mag hier een kolom staan: los van sporen, trappen, liften, hellingen en de rand van een perron? */
function maakVrij(plaats: Bouwplaats, { treinsporen, kopplan }: Stationskaart, vraag: Vlakvraag, poortlijn: number) {
  const { tot } = maakSpoorruimte(treinsporen);
  const rond = [-RUIM_M, 0, RUIM_M];
  return (v: number, u: number) => {
    if (Math.abs(u - poortlijn) < BIJ_POORT_M) return false;
    if (tot(...plaats.stelsel.naarWereld(v, u)) < VAN_SPOOR_M) return false;
    if (kopplan!.hellingen.some(({ vak }) => v > vak[0] - RUIM_M && v < vak[2] + RUIM_M && u > vak[1] - 2 && u < vak[3] + 2)) return false;
    const punten = rond.flatMap((dv) => rond.map((du) => plaats.stelsel.naarWereld(v + dv, u + du)));
    const vloeren = punten.map((punt) => vraag.op(punt).filter(({ soort }) => soort !== 'straat'));
    const y = vloeren[4]![0]?.hoogte(...punten[4]!);
    return y !== undefined && vloeren.every((hier, i) => hier.length > 0
      && hier.every((vloer) => !['trap', 'lift', 'roltrap'].includes(vloer.soort) && Math.abs(vloer.hoogte(...punten[i]!) - y) < 0.1));
  };
}

/** Van het eerste tot het laatste perron, spoor of helling in de wand aan de spoorkant. */
export function zoekSpoorkant(
  { perrons, treinsporen, stelsel, kopplan }: Stationskaart, { v: [van, tot], u: [, wand] }: Kopgebouw,
): readonly [number, number] {
  const vs = [
    ...(kopplan?.hellingen ?? []).flatMap(({ vak }) => (vak[1] < wand && vak[3] > wand ? [vak[0], vak[2]] : [])),
    ...perrons.flatMap(({ vloer }) => snijd(vloer.vlak.map((punt) => stelsel.naarLokaal(punt)), wand, 1)),
    ...treinsporen.flatMap((lijn) => snijd(lijn.map(stelsel.naarLokaal), wand, 1, false))
      .flatMap((v) => [v - NAAST_SPOOR_M, v + NAAST_SPOOR_M]),
  ].filter((v) => v > van && v < tot);
  return vs.length === 0 ? [van, tot] : [Math.min(...vs), Math.max(...vs)];
}

/** Wat er vast staat als de winkels en poortjes erin komen. */
export interface Kopvast {
  kolommen: readonly (readonly [v: number, y: number, u: number])[];
  stadsdeuren: readonly (readonly [number, number])[];
  deuren: Record<'west' | 'oost', readonly (readonly [number, number])[]>;
}

/**
 * Het gebouw om de hal van een kopstation: een dak van ruiten op boomkolommen en vier wanden van glas. De deuren zitten waar de kaart
 * een pad naar binnen tekent.
 */
export function* bouwKopgebouw(
  plaats: Bouwplaats, kaart: Stationskaart, vraag: Vlakvraag, gebouw: Kopgebouw, identiteit: Identiteit,
): Werk<Kopvast> {
  plaats.laag = 'boven';
  yield* legRuitendak(plaats, gebouw, identiteit);
  const kolommen = zoekKolommen(gebouw, maakVrij(plaats, kaart, vraag, gebouw.poortlijn)).map(([v, u]) => {
    const punt = plaats.stelsel.naarWereld(v, u);
    return [v, vraag.op(punt).find(({ soort }) => soort !== 'straat')!.hoogte(...punt), u] as const;
  });
  zetBoomkolommen(plaats, gebouw, kolommen, identiteit.staal);
  yield;
  const deuren = (graden: number) => {
    const wand = graden === 270 ? gebouw.v[0] : gebouw.v[1];
    return maakDeuren(zoekPaden(plaats, wand, graden === 270 ? -1 : 1), gebouw.u, DEUR_BREED_M, SAMEN_M);
  };
  const { voorhuis } = gebouw;
  const stadsdeuren = maakDeuren([...zoekPaden(plaats, voorhuis.u, -1, 1), voorhuis.ingang], voorhuis.v, DEUR_BREED_M, SAMEN_M);
  yield* bouwVoorhuis(plaats, gebouw, stadsdeuren, identiteit);
  for (const wand of maakGlaswanden(gebouw, deuren, zoekSpoorkant(kaart, gebouw))) {
    yield* zetGlaswand(plaats, wand, gebouw.hoog, identiteit.staal);
    if (!identiteit.naam || wand.graden % 180 === 0) continue;
    const [v, u] = wand.op((wand.lang[0] + wand.lang[1]) / 2);
    hangGevelnaam(plaats, { laag: 'boven', v, u, y: gebouw.hoog - 6, graden: wand.graden, breed: 0, diep: 0, hoog: 0, vloer: '' },
      identiteit.naam, () => gebouw.hoog);
  }
  const { halMin, halMax } = plaats.materialen.licht;
  halMin.value.set(gebouw.v[0], -0.5, voorhuis.u);
  halMax.value.set(gebouw.v[1], gebouw.hoog + 3, gebouw.u[1]);
  return { kolommen, stadsdeuren, deuren: { west: deuren(270), oost: deuren(90) } };
}
