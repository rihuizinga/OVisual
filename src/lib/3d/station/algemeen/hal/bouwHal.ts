import type { Voorziening } from '@/services/ov/types';
import type { Punt } from '../../../spoor/spoorpad';
import type { Vloer } from '../../../wereld/typen';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import type { Deurwerk } from '../../bewegend/deuren';
import type { Identiteit } from '../../identiteit';
import type { Schermen } from '../../bewegend/schermen';
import { bouwPand, type Pandkeuze } from '../../winkels/bouwPand';
import { maakZaak } from '../../winkels/zaak';
import { vakOm, voegGatenSamen, type Halplan, type Vak } from '../halplan';
import type { Stationskaart } from '../meetKaart';
import { tekenHal } from '../tekenVloeren';
import { stukOnder, type Kaarttrap } from '../trappen';
import type { Vlakvraag } from '../vlakvraag';
import { hangTrapborden } from './borden';
import { bouwIngang, pandvak, raakt, ruimer, zoekIngangen, type Ingang } from './ingangen';
import { richtLoopstraatIn, zoekLoopstraat } from './loopstraat';
import { kleedAchterkantAan } from './achterkant';
import { legDak, OVERSTEK_M, zetKolommen } from './dak';
import { maakDakvorm } from './dakvorm';
import { bouwGevels, hangGevelnaam } from './gevel';
import { plaatsZaken } from './winkelplan';

/** Vrije ruimte naast en voor een trap, en rond een lift. */
const NAAST_TRAP_M = 1.8;
const VOOR_TRAP_M = 4;
const BIJ_LIFT_M = 2.4;
/** Zo ver aan weerszijden van het midden van de loopstraat staan geen kolommen. */
const LOOPSTRAAT_M = 4;

export interface Halwerk extends Pandkeuze {
  plaats: Bouwplaats;
  kaart: Stationskaart;
  schermen: Schermen;
  deurwerk: Deurwerk;
  identiteit: Identiteit;
}

interface Halstof {
  hal: Halplan;
  vloer: Vloer;
  vraag: Vlakvraag;
  trapgaten: readonly Vak[];
  schachten: readonly Vak[];
  trappen: readonly Kaarttrap[];
}

/** Openingen in de halvloer boven de trappen. */
export function zoekTrapgaten({ y, v, u }: Halplan, trappen: readonly Kaarttrap[]): Vak[] {
  const stukken = trappen.map((trap) => stukOnder(trap, y)).filter((stuk) => stuk.length > 0);
  const gaten = voegGatenSamen(stukken.map((stuk) => vakOm(stuk, 0.05)));
  return gaten.filter((gat) => raakt(gat, [v[0], u[0], v[1], u[1]]));
}

export function legHal(plaats: Bouwplaats, hal: Halplan, gaten: readonly Vak[]): Vloer {
  plaats.vloer({
    id: 'hal', soort: 'hal', laag: 'steen',
    vlak: rechthoek(hal.v[0], hal.u[0], hal.v[1], hal.u[1]),
    gaten: gaten.map((gat) => rechthoek(...gat)),
    hoogte: () => hal.y,
  });
  return plaats.vloeren.at(-1)!;
}

/** De paden van de kaart lopen onder de hal door. Onder een poortje halen we ze weg, anders loop je er zo langs. */
function snijPaden({ stelsel }: Bouwplaats, vraag: Vlakvraag, hal: Vloer, [a, b, c, d]: readonly Punt[], y: number) {
  const gat = [a!, b!, c!, d!].map(([v, u]) => stelsel.naarWereld(v, u));
  const tussen = (p: Punt, q: Punt, deel: number): Punt => [p[0] + (q[0] - p[0]) * deel, p[1] + (q[1] - p[1]) * deel];
  const delen = [0, 0.25, 0.5, 0.75, 1];
  const punten = delen.flatMap((i) => delen.map((k) => tussen(tussen(gat[0]!, gat[1]!, i), tussen(gat[3]!, gat[2]!, i), k)));
  for (const pad of vraag.opHoogte(punten, y)) if (pad !== hal && pad.soort === 'gang') pad.gaten = [...(pad.gaten ?? []), gat];
}

/** Ingangen, winkels, banken en borden in de hal. Geeft terug welke winkels nergens pasten. */
export function* richtHalIn(werk: Halwerk, stof: Halstof, voorzieningen: readonly Voorziening[]) {
  const { plaats, kaart, schermen, deurwerk } = werk;
  const { hal, vloer, vraag, trapgaten, schachten, trappen } = stof;
  plaats.laag = 'boven';
  const bijTrap = trapgaten.map((gat) => ruimer(gat, NAAST_TRAP_M, VOOR_TRAP_M));
  const vast = [...bijTrap, ...schachten.map((schacht) => ruimer(schacht, BIJ_LIFT_M))];
  const ingangen = zoekIngangen(plaats, vraag, hal, [...trapgaten, ...schachten]);
  const bezet = [...vast, ...ingangen.map((ingang) => pandvak(plaats, ingang, 0, ingang.diep + 3))];
  const loopstraat = zoekLoopstraat(hal, trapgaten);
  const wensen = voorzieningen.flatMap((voorziening) => {
    const { soort, plek } = voorziening;
    const punt = plek && soort !== 'dienst' ? plaats.stelsel.naarLokaal(kaart.naar([plek.lat, plek.lng])) : null;
    return punt ? [{ zaak: maakZaak(voorziening), plek: punt }] : [];
  });
  const { zaken, over, vakken } = yield* plaatsZaken(plaats, hal, wensen, bezet, loopstraat);
  const open: Punt[][] = ingangen.flatMap((ingang, i) => bouwIngang(plaats, deurwerk, ingang, i + 1));
  for (const poort of open) snijPaden(plaats, vraag, vloer, poort, hal.y);
  for (const [i, { pand, zaak }] of zaken.entries()) {
    bouwPand(plaats, pand, zaak, werk);
    kleedAchterkantAan(plaats, pand, i);
    yield;
  }
  const panden = zaken.map(({ pand }) => pandvak(plaats, pand, -0.02, pand.diep + 0.1));
  open.push(...panden.map((pand) => rechthoek(...pand)));
  vloer.gaten = [...(vloer.gaten ?? []), ...open.map((vlak) => vlak.map(([v, u]) => plaats.stelsel.naarWereld(v, u)))];
  yield;
  richtLoopstraatIn(plaats, schermen, hal, loopstraat, [...bezet, ...vakken]);
  hangTrapborden(plaats, kaart, hal, trapgaten, trappen);
  yield;
  yield* tekenHal(plaats, hal, { trapgaten, schachten, panden }, vloer, vraag);
  const straat: Vak = [hal.v[0], loopstraat - LOOPSTRAAT_M, hal.v[1], loopstraat + LOOPSTRAAT_M];
  yield* bouwSchil(werk, stof, ingangen, [...bezet, ...vakken, straat]);
  return over;
}

/** Gevels, dak en kolommen, met de naam boven elke ingang. */
function* bouwSchil(werk: Halwerk, { hal, vloer, vraag }: Halstof, ingangen: readonly Ingang[], bezet: readonly Vak[]) {
  const { plaats, kaart, identiteit } = werk;
  const dak = maakDakvorm(hal, identiteit.dak);
  bouwGevels(plaats, hal, vloer, vraag, dak);
  for (const ingang of ingangen) if (identiteit.naam) hangGevelnaam(plaats, ingang, identiteit.naam, dak);
  yield;
  yield* legDak(plaats, hal, dak, identiteit);
  zetKolommen(plaats, hal, dak, identiteit, bezet);
  const { halMin, halMax } = plaats.materialen.licht;
  // Ook onder de hal branden de lampen. De buitenste rand van het dak hoort bij buiten en is 's nachts donker.
  const rand = OVERSTEK_M - 0.05;
  halMin.value.set(hal.v[0] - rand, kaart.perronY - 1, hal.u[0] - rand);
  halMax.value.set(hal.v[1] + rand, hal.y + 14, hal.u[1] + rand);
  yield;
}
