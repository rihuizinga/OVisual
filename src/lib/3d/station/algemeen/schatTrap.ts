import type { Stationstrap } from '../../navigatie';
import { maakSpoorruimte } from '../../navigatie/vloeren/spoorruimte';
import type { Punt } from '../../spoor/spoorpad';
import { ligtBinnen } from '../basis/vlakzoeker';
import type { Vloer } from '../../wereld/typen';
import { lengteas } from '../vorm';
import type { Kaartperron, Stationskaart } from './meetKaart';
import { maakVlakvraag, type Vlakvraag } from './vlakvraag';

/** Meters vooruit per meter omhoog, zoals bij een gewone stationstrap. */
const VLAK_PER_HOOG = 1.8;
/** Van ruim naar smal: op een smal perron past alleen een smalle trap. */
const BREEDTES_M = [2.4, 1.8, 1.4];
/** Naast de trap moet je er nog langs kunnen. */
const LANGS_M = 0.5;
/** Zo veel ruimte heeft een rolstoel nodig om erlangs te komen, bijvoorbeeld van de lift naar de trein. */
const ROLSTOEL_M = 1.2;
const STAP_M = 1;
const DWARS_M = 0.5;
const DICHTBIJ = 4;
const BREEDSTE_PERRON_M = 20;

/** Middens van het perron, om de meter; zo loopt een trap mee met een krom perron. */
function middens({ vlak }: Vloer): Punt[] {
  const { midden, richting: [rx, rz], half } = lengteas(vlak);
  const aantal = Math.floor(half / STAP_M);
  return Array.from({ length: aantal * 2 + 1 }, (_, i) => (i - aantal) * STAP_M).flatMap((langs) => {
    const binnen: number[] = [];
    for (let dwars = -BREEDSTE_PERRON_M / 2; dwars <= BREEDSTE_PERRON_M / 2; dwars += DWARS_M) {
      if (ligtBinnen([midden[0] + rx * langs - rz * dwars, midden[1] + rz * langs + rx * dwars], vlak)) binnen.push(dwars);
    }
    if (binnen.length === 0) return [];
    const dwars = (binnen[0]! + binnen.at(-1)!) / 2;
    return [[midden[0] + rx * langs - rz * dwars, midden[1] + rz * langs + rx * dwars] as Punt];
  });
}

/** Past de trap helemaal op het perron, zonder andere trap in de weg? */
function past(van: Punt, naar: Punt, breed: number, perron: Vloer, vraag: Vlakvraag): boolean {
  const lengte = Math.hypot(naar[0] - van[0], naar[1] - van[1]);
  const [rx, rz] = [(naar[0] - van[0]) / lengte, (naar[1] - van[1]) / lengte];
  for (let weg = 0; weg <= lengte + 1.5; weg += 0.75) {
    for (const opzij of [-1, 0, 1]) {
      const ver = opzij * (breed / 2 + LANGS_M);
      const punt: Punt = [van[0] + rx * weg - rz * ver, van[1] + rz * weg + rx * ver];
      if (!ligtBinnen(punt, perron.vlak) || perron.gaten?.some((gat) => ligtBinnen(punt, gat))) return false;
      if (vraag.op(punt).some(({ soort }) => soort === 'trap')) return false;
    }
  }
  return true;
}

/**
 * De trap vanaf punt `i` op de middellijn, naar één kant. Geeft null als hij daar niet past. `mik` is hoeveel punten verder we richten:
 * op een krom perron het eind van de trap, op een perron met een breder stuk juist vlakbij.
 */
function probeer(lijn: readonly Punt[], i: number, kant: 1 | -1, mik: number, ver: number, opGang: (punt: Punt) => boolean) {
  // Meet vanaf het eerste punt voorbij de gang: ernaast kan het perron breder zijn, en dan komt de trap scheef te liggen.
  let n = i;
  while (lijn[n] && opGang(lijn[n]!)) n += kant;
  const [start, doel] = [lijn[n], lijn[n + kant * mik]];
  if (!start || !doel) return null;
  const lang = Math.hypot(doel[0] - start[0], doel[1] - start[1]);
  const op = (m: number): Punt => [start[0] + ((doel[0] - start[0]) / lang) * m, start[1] + ((doel[1] - start[1]) / lang) * m];
  // De brug kan schuin liggen: begin precies waar de gang ophoudt.
  let rand = 0;
  while (rand > -STAP_M * 2 && !opGang(op(rand))) rand -= 0.25;
  // Onder een gang die met het perron meeloopt, stoot je je hoofd.
  if (!opGang(op(rand)) || [0.5, 1.5, 3].some((m) => opGang(op(rand + m)))) return null;
  return [op(rand), op(rand + ver)] as const;
}

type Stuk = readonly [begin: Punt, eind: Punt];

/**
 * Op een smal perron staat een trap in het midden aan beide kanten in de weg. Dan schuift hij naar de kant zonder trein, zodat er
 * aan de spoorkant één ruime doorgang overblijft. Past ook dat niet, dan blijft hij staan.
 */
export function schuifOpzij([begin, eind]: Stuk, breed: number, perron: Vloer, totSpoor: (punt: Punt) => number): Stuk {
  const lengte = Math.hypot(eind[0] - begin[0], eind[1] - begin[1]);
  const [rx, rz] = [(eind[0] - begin[0]) / lengte, (eind[1] - begin[1]) / lengte];
  const plek = (weg: number, opzij: number): Punt => [begin[0] + rx * weg - rz * opzij, begin[1] + rz * weg + rx * opzij];
  const vrij = (kant: 1 | -1) => {
    let ver = breed / 2;
    const past = () => [0.25, 0.5, 0.75, 1].every((deel) => ligtBinnen(plek(lengte * deel, kant * (ver + 0.1)), perron.vlak));
    while (ver < BREEDSTE_PERRON_M && past()) ver += 0.1;
    return ver - breed / 2;
  };
  const spoorkant = totSpoor(plek(lengte / 2, breed)) < totSpoor(plek(lengte / 2, -breed)) ? 1 : -1;
  const [voor, achter] = [vrij(spoorkant), vrij(spoorkant === 1 ? -1 : 1)];
  if (Math.max(voor, achter) >= ROLSTOEL_M || voor + achter < ROLSTOEL_M) return [begin, eind];
  return [plek(0, -spoorkant * achter), plek(lengte, -spoorkant * achter)];
}

function maakTrap(
  { vloer }: Kaartperron, perronY: number, bereikbaar: ReadonlySet<Vloer>, vraag: Vlakvraag, totSpoor: (punt: Punt) => number,
): Stationstrap | null {
  const lijn = middens(vloer);
  /** De brug of tunnel uit het bereikbare deel die hier over het perron of eronderdoor gaat. */
  const gangOp = (plek: Punt) => vraag.op(plek).find((ander) => bereikbaar.has(ander) && ander.soort !== 'trap'
    && Math.abs(ander.hoogte(...plek) - perronY) > 2);
  for (const breed of BREEDTES_M) {
    for (const [i, plek] of lijn.entries()) {
      const gang = gangOp(plek);
      if (!gang) continue;
      const y = gang.hoogte(...plek);
      const ver = Math.abs(y - perronY) * VLAK_PER_HOOG;
      const opGang = (punt: Punt) => vraag.op(punt).some((ander) => Math.abs(ander.hoogte(...punt) - y) < 0.1);
      // Eerst naar de kant met het meeste perron: op een smal perron kom je niet langs het trapgat.
      for (const kant of i < lijn.length / 2 ? [1, -1] as const : [-1, 1] as const) {
        for (const mik of [Math.round(ver / STAP_M), DICHTBIJ]) {
          const trap = probeer(lijn, i, kant, mik, ver, opGang);
          if (!trap || !past(...trap, breed, vloer, vraag)) continue;
          const [begin, eind] = schuifOpzij(trap, breed, vloer, totSpoor);
          const loop: Stationstrap['lijn'] = [[eind[0], perronY, eind[1]], [begin[0], y, begin[1]]];
          return { lijn: y > perronY ? loop : loop.toReversed(), breedte: breed };
        }
      }
    }
  }
  return null;
}

/**
 * Een perron zonder bekende trap krijgt er een waar een brug of tunnel het kruist, zodat je er kunt komen. Zo'n trap is een schatting:
 * alleen om in de wereld rond te lopen, nooit voor reisadvies. Kruist er niets, dan blijft het perron onbereikbaar en staat het in `los`.
 */
export function* schatTrappen({ perrons, perronY, treinsporen }: Stationskaart, vloeren: readonly Vloer[], groot: ReadonlySet<Vloer>) {
  const [vraag, { tot }] = [maakVlakvraag(vloeren), maakSpoorruimte(treinsporen)];
  const [trappen, los]: [Stationstrap[], string[]] = [[], []];
  for (const perron of perrons) {
    const vloer = vloeren.find(({ id }) => id === perron.id)!;
    if (perron.klein || groot.has(vloer)) continue;
    const trap = maakTrap({ ...perron, vloer }, perronY, groot, vraag, (punt) => tot(...punt));
    if (trap) trappen.push(trap);
    else los.push(perron.id);
    yield;
  }
  return { trappen, los };
}
