import type { Stationstrap } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import { ligtBinnen } from '../basis/vlakzoeker';
import type { Vloer } from '../../wereld/typen';
import { lengteas } from '../vorm';
import type { Kaartperron, Stationskaart } from './meetKaart';
import { maakVlakvraag, type Vlakvraag } from './vlakvraag';

/** Meters vooruit per meter omhoog, zoals bij een gewone stationstrap. */
const VLAK_PER_HOOG = 1.8;
const BREED_M = 2.4;
/** Naast de trap moet je er nog langs kunnen. */
const LANGS_M = 0.5;
const HALVE_GANG_M = 2;
const STAP_M = 1;

/** Punten op de middellijn van het perron waar een brug of tunnel uit het bereikbare deel overheen of onderdoor gaat. */
function kruisingen({ vloer }: Kaartperron, perronY: number, bereikbaar: ReadonlySet<Vloer>, vraag: Vlakvraag) {
  const { midden, richting, half } = lengteas(vloer.vlak);
  const aantal = Math.floor(half / STAP_M);
  return Array.from({ length: aantal * 2 + 1 }, (_, i): Punt => {
    const langs = (i - aantal) * STAP_M;
    return [midden[0] + richting[0] * langs, midden[1] + richting[1] * langs];
  }).flatMap((plek) => {
    const gang = vraag.op(plek).find((ander) => bereikbaar.has(ander) && ander.soort !== 'trap'
      && Math.abs(ander.hoogte(...plek) - perronY) > 2);
    return gang ? [{ plek, y: gang.hoogte(...plek), richting }] : [];
  });
}

/** Past de trap helemaal op het perron, zonder andere trap in de weg? */
function past(van: Punt, naar: Punt, perron: Vloer, vraag: Vlakvraag): boolean {
  const lengte = Math.hypot(naar[0] - van[0], naar[1] - van[1]);
  const [rx, rz] = [(naar[0] - van[0]) / lengte, (naar[1] - van[1]) / lengte];
  for (let weg = 0; weg <= lengte + 1.5; weg += 0.75) {
    for (const opzij of [-1, 0, 1]) {
      const ver = opzij * (BREED_M / 2 + LANGS_M);
      const punt: Punt = [van[0] + rx * weg - rz * ver, van[1] + rz * weg + rx * ver];
      if (!ligtBinnen(punt, perron.vlak) || perron.gaten?.some((gat) => ligtBinnen(punt, gat))) return false;
      if (vraag.op(punt).some(({ soort }) => soort === 'trap')) return false;
    }
  }
  return true;
}

function maakTrap(perron: Kaartperron, perronY: number, bereikbaar: ReadonlySet<Vloer>, vraag: Vlakvraag): Stationstrap | null {
  for (const { plek, y, richting } of kruisingen(perron, perronY, bereikbaar, vraag)) {
    const ver = Math.abs(y - perronY) * VLAK_PER_HOOG;
    for (const kant of [1, -1]) {
      const op = (m: number): Punt => [plek[0] + richting[0] * kant * m, plek[1] + richting[1] * kant * m];
      // De brug kan schuin liggen: begin waar de gang ophoudt.
      let rand = 0;
      const opGang = (m: number) => vraag.op(op(m)).some((vloer) => Math.abs(vloer.hoogte(...op(m)) - y) < 0.1);
      while (rand < HALVE_GANG_M * 4 && opGang(rand + 0.25)) rand += 0.25;
      const [begin, eind] = [op(rand), op(rand + ver)];
      if (!past(begin, eind, perron.vloer, vraag)) continue;
      const lijn: Stationstrap['lijn'] = [[eind[0], perronY, eind[1]], [begin[0], y, begin[1]]];
      return { lijn: y > perronY ? lijn : lijn.toReversed(), breedte: BREED_M };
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
