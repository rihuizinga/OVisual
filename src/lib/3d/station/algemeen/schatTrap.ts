import type { Stationstrap } from '../../navigatie';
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
const HALVE_GANG_M = 2;
const STAP_M = 1;
const DWARS_M = 0.5;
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

function maakTrap({ vloer }: Kaartperron, perronY: number, bereikbaar: ReadonlySet<Vloer>, vraag: Vlakvraag): Stationstrap | null {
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
      for (const kant of [1, -1]) {
        const doel = lijn[i + kant * Math.round(ver / STAP_M)];
        if (!doel) continue;
        const lang = Math.hypot(doel[0] - plek[0], doel[1] - plek[1]);
        const op = (m: number): Punt => [plek[0] + ((doel[0] - plek[0]) / lang) * m, plek[1] + ((doel[1] - plek[1]) / lang) * m];
        // De brug kan schuin liggen: begin waar de gang ophoudt.
        let rand = 0;
        const opGang = (m: number) => vraag.op(op(m)).some((ander) => Math.abs(ander.hoogte(...op(m)) - y) < 0.1);
        while (rand < HALVE_GANG_M * 4 && opGang(rand + 0.25)) rand += 0.25;
        // Onder een gang die met het perron meeloopt, stoot je je hoofd.
        if ([0.5, 1.5, 3].some((m) => opGang(rand + m))) continue;
        const [begin, eind] = [op(rand), op(rand + ver)];
        if (!past(begin, eind, breed, vloer, vraag)) continue;
        const loop: Stationstrap['lijn'] = [[eind[0], perronY, eind[1]], [begin[0], y, begin[1]]];
        return { lijn: y > perronY ? loop : loop.toReversed(), breedte: breed };
      }
    }
  }
  return null;
}

/**
 * Een perron zonder bekende trap krijgt er een waar een brug of tunnel het kruist, zodat je er kunt komen. Zo'n trap is een schatting:
 * alleen om in de wereld rond te lopen, nooit voor reisadvies. Kruist er niets, dan blijft het perron onbereikbaar en staat het in `los`.
 */
export function* schatTrappen({ perrons, perronY }: Stationskaart, vloeren: readonly Vloer[], groot: ReadonlySet<Vloer>) {
  const vraag = maakVlakvraag(vloeren);
  const [trappen, los]: [Stationstrap[], string[]] = [[], []];
  for (const perron of perrons) {
    const vloer = vloeren.find(({ id }) => id === perron.id)!;
    if (perron.klein || groot.has(vloer)) continue;
    const trap = maakTrap({ ...perron, vloer }, perronY, groot, vraag);
    if (trap) trappen.push(trap);
    else los.push(perron.id);
    yield;
  }
  return { trappen, los };
}
