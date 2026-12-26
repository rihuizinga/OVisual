import { dichtstOpLijn, type Punt } from '../../../spoor/spoorpad';
import type { Stopplek } from '../meetKaart';

/** Een bordje dat zo dicht bij een spoor staat, hoort daarbij. */
const OP_SPOOR_M = 1.5;
/** In een kopstation staat het bordje soms voorbij het stootjuk, in het verlengde van het spoor. */
const VOORBIJ_M = 75;
const AANSLUITING_M = 1;
/** Net binnen het eind, zodat het spoor zelf het dichtst bij blijft. */
const BINNEN_M = 0.5;

const ver = (a: Punt, b: Punt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Uiteinden waar geen ander spoor op aansluit, met de richting waarin het spoor zou doorlopen. */
function doodlopend(lijnen: readonly (readonly Punt[])[]) {
  return lijnen.flatMap((lijn, i) => [lijn, lijn.toReversed()].flatMap((heen) => {
    const [eind, vorige] = [heen[0]!, heen[1]!];
    if (lijnen.some((ander, k) => k !== i && dichtstOpLijn(ander, eind).afstand < AANSLUITING_M)) return [];
    const lengte = ver(vorige, eind) || 1;
    return [{ eind, richting: [(eind[0] - vorige[0]) / lengte, (eind[1] - vorige[1]) / lengte] as Punt }];
  }));
}

/**
 * Schuift een bordje dat voorbij het eind van zijn spoor staat terug naar dat eind. Zonder dat vindt de trein geen spoor, of hij
 * pakt het spoor ernaast. Alle andere bordjes blijven waar ze staan.
 */
export function zetOpSpoor(stopplekken: readonly Stopplek[], sporen: readonly (readonly Punt[])[]): Stopplek[] {
  const lijnen = sporen.filter((lijn) => lijn.length > 1);
  const einden = doodlopend(lijnen);
  return stopplekken.map((stopplek) => {
    const { plek } = stopplek;
    if (lijnen.some((lijn) => dichtstOpLijn(lijn, plek).afstand < OP_SPOOR_M)) return stopplek;
    const [beste] = einden.map(({ eind, richting: [rx, rz] }) => {
      const [dx, dz] = [plek[0] - eind[0], plek[1] - eind[1]];
      return { eind, rx, rz, weg: dx * rx + dz * rz, opzij: Math.abs(dx * rz - dz * rx) };
    }).filter(({ weg, opzij }) => weg > 0 && weg < VOORBIJ_M && opzij < OP_SPOOR_M).toSorted((a, b) => a.opzij - b.opzij);
    return beste ? { ...stopplek, plek: [beste.eind[0] - beste.rx * BINNEN_M, beste.eind[1] - beste.rz * BINNEN_M] } : stopplek;
  });
}
