import type { Voorziening } from '@/services/ov/types';
import type { Werk } from '../../../navigatie/werk';
import type { Punt } from '../../../spoor/spoorpad';
import type { Drie } from '../../basis/vormen';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { balustrade } from '../../onderdelen/hek';
import { bouwPand } from '../../winkels/bouwPand';
import { maakPandmaat, type Winkelpand } from '../../winkels/pand';
import { maakZaak } from '../../winkels/zaak';
import { kleedAchterkantAan, zetNaamRondom } from '../hal/achterkant';
import type { Halwerk } from '../hal/bouwHal';
import { bouwIngang, pandvak, raakt, ruimer, zoekIngangen, type Ingang } from '../hal/ingangen';
import { bankeiland, EILAND } from '../hal/loopstraat';
import { snijPaden } from '../hal/snijPaden';
import { plaatsZaken } from '../hal/winkelplan';
import { vakOm, verdeelVak, type Halplan, type Vak } from '../halplan';
import type { Vlakvraag } from '../vlakvraag';
import type { Kopvast } from './bouwKopgebouw';
import type { Kopgebouw } from './gebouw';
import type { Stationskaart } from '../meetKaart';
import type { Kopplan } from './kopvloer';

/** Zo ver van de zijwanden houdt de rij poortjes op; daar zitten de deuren. */
const OPZIJ_M = 5;
/** Poortjes staan in groepen, met zo veel meter hek ervoor. */
const [GROEPEN, VOOR_POORT_M] = [3, 3];
/** Tussen de winkels en de poortjes. */
const PLEIN_M = 8;
/** Vrije loop achter elke deur: halve breedte, en bij de zijdeuren hoe ver naar binnen. */
const [LOOP_M, LOOP_DIEP_M] = [3, 12];
/** Midden van de loopstraat, vanaf de glazen wand naar de stad; daar kijken de winkels op uit. */
const STRAAT_M = 3;
const BORD_M = 13;
/** Een trap met de voet zo dicht bij een zijwand hoort bij de deur daar. */
const BIJ_DEUR_M = 3;
const [GELIJK_M, VERDIEPING_M] = [0.3, 2];
/** Breedte van het vak met poortjes aan de voet van een trap, en de halve breedte van zo'n trap. */
const [VOET_BREED_M, TRAP_HALF_M] = [7, 1.05];
const LANGS_TRAP_M = 2.2;
/** Staat een andere zaak dichterbij dan dit, dan zie je die kant niet. */
const NAAST_M = 0.6;
/** Banken staan zo ver uit elkaar, van de zijwand en achter de poortjes. */
const [BANK_TUSSEN_M, BANK_ZIJ_M, BANK_VER_M] = [16, 12, [8, 10, 12]];
/** Rond een trap of helling blijft dit vrij. */
const BANK_VRIJ_M = 2;

export const isKopvloer = (id: string) => id.startsWith('gang:kop');

/** Onder het kantoor kijkt een zaak uit op de dichtstbijzijnde loop vanaf het plein, in de hoge hal op de poortjes. */
export function kiesKijkkant([v, u]: Punt, glas: number, deuren: Kopvast['stadsdeuren']): number {
  if (u > glas || deuren.length === 0) return 180;
  const loop = deuren.map(([a, b]) => (a + b) / 2).toSorted((a, b) => Math.abs(a - v) - Math.abs(b - v))[0]!;
  return loop > v ? 90 : 270;
}

/** Aan welke kanten staat er geen andere zaak vlak tegenaan? */
export function vrijeKanten(plaats: Bouwplaats, pand: Winkelpand, vakken: readonly Vak[]) {
  const { op } = maakPandmaat(plaats, pand);
  const vrij = ([v, u]: Punt) => !vakken.some(([v0, u0, v1, u1]) => v > v0 && v < v1 && u > u0 && u < u1);
  return {
    rug: vrij(op(pand.diep + NAAST_M, 0)),
    zij: ([1, -1] as const).filter((kant) => vrij(op(pand.diep / 2, kant * (pand.breed / 2 + NAAST_M)))),
  };
}

function* zetWinkels(
  werk: Halwerk, gebouw: Kopgebouw, voorzieningen: readonly Voorziening[], bezet: readonly Vak[], deuren: Kopvast['stadsdeuren'],
) {
  const { plaats, kaart } = werk;
  const { voorhuis: { v, u }, poortlijn, u: [glas] } = gebouw;
  const hal: Halplan = { y: 0, v: [v[0] + 0.3, v[1] - 0.3], u: [u + 0.4, poortlijn - PLEIN_M] };
  const wensen = voorzieningen.flatMap((voorziening) => {
    if (!voorziening.plek || voorziening.soort === 'dienst') return [];
    const plek = plaats.stelsel.naarLokaal(kaart.naar([voorziening.plek.lat, voorziening.plek.lng]));
    return [{ zaak: maakZaak(voorziening), plek, kijkt: kiesKijkkant(plek, glas, deuren) }];
  });
  const { zaken, over } = yield* plaatsZaken(plaats, hal, wensen, bezet, glas - STRAAT_M);
  for (const [i, { pand, zaak }] of zaken.entries()) {
    bouwPand(plaats, { ...pand, vloer: '' }, zaak, werk);
    kleedAchterkantAan(plaats, pand, i);
    zetNaamRondom(plaats, pand, zaak, vrijeKanten(plaats, pand, zaken.map(({ pand: ander }) => pandvak(plaats, ander, 0, ander.diep))));
    yield;
  }
  return { over, panden: zaken.map(({ pand }) => pandvak(plaats, pand, -0.02, pand.diep + 0.1)) };
}

/** Een trap die achter de poortjes in de hal uitkomt, zoals die van de tramhalte: ook daar check je in. `graden` kijkt de trap op. */
export function zoekTrapvoeten({ trappen, stelsel }: Stationskaart, { v: [west, oost], u: [, eind], poortlijn }: Kopgebouw): Ingang[] {
  return trappen.flatMap(({ lijn }): Ingang[] => {
    const [voet, top] = [lijn[0]!, lijn.at(-1)!];
    const [[v, u], [tv, tu]] = [voet, top].map(([x, , z]) => stelsel.naarLokaal([x, z])) as [Punt, Punt];
    const binnen = v > west + BIJ_DEUR_M && v < oost - BIJ_DEUR_M && u > poortlijn && u < eind;
    if (!binnen || Math.abs(voet[1]) > GELIJK_M || top[1] < VERDIEPING_M || Math.abs(tu - u) < Math.abs(tv - v)) return [];
    return [{ laag: 'boven', v, u, y: 0, graden: tu > u ? 180 : 0, breed: VOET_BREED_M, diep: 4, hoog: 3, vloer: '' }];
  });
}

/** Poortjes over de hele breedte, bij elke zijdeur die erachter uitkomt en aan de voet van elke trap van buiten. */
function zetPoortjes({ plaats, deurwerk, kaart }: Halwerk, gebouw: Kopgebouw, vraag: Vlakvraag): Punt[][] {
  const { v: [west, oost], u: [, eind], poortlijn } = gebouw;
  const [van, tot] = [west + OPZIJ_M, oost - OPZIJ_M];
  const breed = (tot - van) / GROEPEN;
  const midden = Array.from({ length: GROEPEN }, (_, i): Ingang => ({
    laag: 'boven', v: van + breed * (i + 0.5), u: poortlijn - VOOR_POORT_M, y: 0, graden: 0, breed, diep: VOOR_POORT_M, hoog: 3, vloer: '',
  }));
  balustrade(plaats, [[west, poortlijn], [van, poortlijn]], 0);
  balustrade(plaats, [[tot, poortlijn], [oost, poortlijn]], 0);
  const opzij = zoekIngangen(plaats, vraag, { y: 0, v: [west, oost], u: [poortlijn, eind] }, [])
    .filter(({ graden }) => graden % 180 !== 0).map((ingang) => ({ ...ingang, vloer: '' }));
  const voeten = zoekTrapvoeten(kaart, gebouw);
  // Het hek loopt een stuk langs de trap door: van de onderste treden stap je anders zo opzij de hal in.
  for (const voet of voeten) {
    const { op } = maakPandmaat(plaats, voet);
    for (const kant of [-1, 1]) {
      const rand = (kant * VOET_BREED_M) / 2;
      balustrade(plaats, [op(-LANGS_TRAP_M, kant * TRAP_HALF_M), op(-LANGS_TRAP_M, rand), op(0, rand)], 0);
    }
  }
  return [...midden, ...opzij, ...voeten].flatMap((ingang, i) => bouwIngang(plaats, deurwerk, ingang, i + 1));
}

/** Banken met groen achter de poortjes, waar je op je trein wacht. Plek en model zijn geschat. */
export function kiesBankplekken({ v: [west, oost], poortlijn }: Kopgebouw, bezet: readonly Vak[]): Punt[] {
  const [half, diep] = EILAND;
  const plekken: Punt[] = [];
  for (let v = west + BANK_ZIJ_M; v < oost - BANK_ZIJ_M; v += 1) {
    const vorige = plekken.at(-1);
    if (vorige && v - vorige[0] < BANK_TUSSEN_M) continue;
    const u = BANK_VER_M.map((ver) => poortlijn + ver).find((hier) =>
      !bezet.some((vak) => raakt(vak, [v - half, hier - diep, v + half, hier + diep])));
    if (u !== undefined) plekken.push([v, u]);
  }
  return plekken;
}

/** Winkels, poortjes en grote borden in de hal van een kopstation. Geeft terug voor welke zaken geen plek was. */
export function* richtKophalIn(
  werk: Halwerk, gebouw: Kopgebouw, vraag: Vlakvraag, voorzieningen: readonly Voorziening[], { kolommen, stadsdeuren, deuren }: Kopvast,
): Werk<string[]> {
  const { plaats, schermen } = werk;
  const { v: [west, oost], voorhuis, poortlijn } = gebouw;
  const borden = [1, 3].map((deel): Punt => [west + ((oost - west) * deel) / 4 + 4, poortlijn - BORD_M]);
  const bezet: Vak[] = [
    ...kolommen.map(([v, , u]) => ruimer([v, u, v, u], 1.2)),
    ...borden.map(([v, u]) => ruimer([v, u, v, u], 2.6, 1.5)),
    ...stadsdeuren.map(([a, b]): Vak => [(a + b) / 2 - LOOP_M, voorhuis.u, (a + b) / 2 + LOOP_M, gebouw.u[0]]),
    ...deuren.west.map(([a, b]): Vak => [west, a, west + LOOP_DIEP_M, b]),
    ...deuren.oost.map(([a, b]): Vak => [oost - LOOP_DIEP_M, a, oost, b]),
  ];
  const poorten = zetPoortjes(werk, gebouw, vraag);
  yield;
  const { over, panden } = yield* zetWinkels(werk, gebouw, voorzieningen, bezet, stadsdeuren);
  for (const gat of [...poorten, ...panden.map((vak) => rechthoek(...vak))]) snijPaden(plaats, vraag, gat, 0);
  for (const [v, u] of borden) schermen.halbord('boven', [v, 0, u], 0);
  const steil = plaats.vloeren
    .filter(({ id, soort }) => id.startsWith('gang:opstap') || ['trap', 'roltrap', 'lift', 'perron'].includes(soort))
    .map(({ vlak }) => ruimer(vakOm(vlak.map((punt) => plaats.stelsel.naarLokaal(punt))), BANK_VRIJ_M));
  kiesBankplekken(gebouw, [...bezet, ...poorten.map((gat) => ruimer(vakOm(gat), BANK_VRIJ_M)), ...steil])
    .forEach(([v, u], i) => bankeiland(plaats, v, 0, u, i, ''));
  // De hal bestaat uit vloerstroken naast elkaar; welke het is, weten we pas als alles staat.
  for (const plek of plaats.plekken) if (plek.vloer === '') plek.vloer = vraag.bij([plek.x, plek.z], plek.y)?.id ?? '';
  return over;
}

function legVak(plaats: Bouwplaats, [v0, u0, v1, u1]: Vak) {
  const hoeken: [Drie, Drie, Drie, Drie] = [[v0, 0, u0], [v0, 0, u1], [v1, 0, u1], [v1, 0, u0]];
  plaats.vlak('hal').vierhoek(hoeken, hoeken.map(([v, , u]): Punt => [v, u]) as [Punt, Punt, Punt, Punt]);
}

/** Tekent de halvloer, met openingen voor de hellingen, de winkels en de poortjes. Een poortje heeft zijn eigen stuk vloer. */
export function* legKopvloer(plaats: Bouwplaats, { vakken }: Kopplan) {
  const lokaal = (vlak: readonly Punt[]) => vakOm(vlak.map((punt) => plaats.stelsel.naarLokaal(punt)));
  const gaten = plaats.vloeren.filter(({ id }) => isKopvloer(id)).flatMap(({ gaten: hier = [] }) => hier.map(lokaal));
  const uniek = [...new Map(gaten.map((gat) => [gat.map((m) => m.toFixed(2)).join(), gat])).values()];
  for (const vak of vakken) {
    for (const stuk of verdeelVak(vak, uniek)) legVak(plaats, stuk);
    yield;
  }
  for (const { soort, vlak } of plaats.vloeren) if (soort === 'deur') legVak(plaats, lokaal(vlak));
}
