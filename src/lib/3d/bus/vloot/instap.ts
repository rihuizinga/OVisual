import type { Bedienbaar, Handeling, Plaats, Stand } from '../../wereld/typen';
import { hoekIn, naarBus, naarWereld } from '../binnen/ligging';
import { deurenAan } from '../soort/typen';
import type { RijdendeBus } from './bus';

/** Zo dichtbij moet je zijn voor de deur, en voor een paal of knop in de bus. */
const [DEUR_M, PAAL_M] = [2.4, 1.1];
/** Bij een halte kun je er overal in het voertuig uit; je loopt dan zelf naar de deur. */
const HEEL_M = 40;
/** Zo ver van de bus sta je op de stoep. */
const BUITEN_M = 0.95;

const plat = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);
export const busnaam = ({ vertrek, soort }: Pick<RijdendeBus, 'vertrek' | 'soort'>) =>
  `${soort.naam === 'tram' ? 'Tram' : 'Bus'} ${vertrek.lijn} naar ${vertrek.bestemming}`;

export interface Instapknoppen {
  binnen: boolean;
  ingecheckt: boolean;
  /** Komt hij bij een halte waar je eruit kunt? */
  kanStoppen: boolean;
  stapIn: (binnen: Stand, lezer: Plaats) => void;
  stapUit: (buiten: Stand, lezer: Plaats) => void;
  checkIn: (lezer: Plaats) => void;
  checkUit: (lezer: Plaats) => void;
  drukStop: (knop: Plaats) => void;
}

function dichtstbij<T>(lijst: readonly T[], ver: (een: T) => number): { een: T; ver: number } {
  return lijst.map((een) => ({ een, ver: ver(een) })).sort((a, b) => a.ver - b.ver)[0]!;
}

/** "Instappen" op de stoep en "Uitstappen" binnen, bij de dichtstbijzijnde open deur. */
function deurknop(bus: RijdendeBus, ik: Plaats, { binnen, stapIn, stapUit }: Instapknoppen): Bedienbaar | null {
  if (!bus.open()) return null;
  const [{ half, vloer, lezers, lezerY }, kant] = [bus.soort, bus.kant()];
  const [stand, hier] = [bus.stand(), naarBus(bus.stand(), ik)];
  const { een: deur } = dichtstbij(
    deurenAan(bus.soort, kant).map(({ van, tot, i }) => ({ i, z: (van + tot) / 2 })), ({ z }) => Math.abs(z - hier.z),
  );
  const [erin, eruit] = [{ x: kant * 0.35, y: vloer, z: deur.z }, { x: kant * (half + BUITEN_M), y: -stand.y, z: deur.z }];
  const staat = binnen ? erin : eruit;
  const opHalte = binnen && bus.rit.stop > 0;
  const bereik = opHalte ? HEEL_M : DEUR_M;
  if (Math.hypot(staat.x - hier.x, staat.z - hier.z) > bereik || Math.abs(hier.y) > 1) return null;
  const paal = lezers.find((een) => een.deur === deur.i)!;
  const lezer = naarWereld(stand, { x: paal.x, y: lezerY, z: paal.z });
  const hoek = hoekIn(stand, deur.z);
  const doe = binnen
    ? () => stapUit({ ...naarWereld(stand, eruit), hoek: hoek + (kant * Math.PI) / 2 }, lezer)
    : () => stapIn({ ...naarWereld(stand, erin), hoek: hoek - (kant * Math.PI) / 2 }, lezer);
  const wat: Handeling = binnen ? { id: 'uitstappen', naam: 'Uitstappen', doe } : { id: 'instappen', naam: 'Instappen', doe };
  return {
    id: `bus-${bus.vertrek.rit}-${wat.id}`, naam: busnaam(bus), bereik, handelingen: () => [wat],
    plek: () => naarWereld(bus.stand(), { x: kant * half, y: 1.3, z: deur.z }),
    // Wie wacht, kijkt naar het bord en niet naar de deur.
    ...((!binnen || opHalte) && { altijd: true }),
  };
}

/** De paal bij de deur om in of uit te checken. */
function lezerknop(bus: RijdendeBus, ik: Plaats, { ingecheckt, checkIn, checkUit }: Instapknoppen): Bedienbaar | null {
  const hier = naarBus(bus.stand(), ik);
  const { een: paal, ver } = dichtstbij(bus.soort.lezers, (een) => plat({ ...een, y: 0 }, hier));
  if (ver > PAAL_M || (ingecheckt && !bus.open())) return null;
  const plek = () => naarWereld(bus.stand(), { x: paal.x, y: bus.soort.lezerY, z: paal.z });
  const wat: Handeling = ingecheckt
    ? { id: 'uitchecken', naam: 'Check uit', gebaar: 'drukken', doe: () => checkUit(plek()) }
    : { id: 'inchecken', naam: 'Check in', gebaar: 'drukken', doe: () => checkIn(plek()) };
  return {
    id: `bus-${bus.vertrek.rit}-lezer`, naam: 'Kaartlezer', bereik: PAAL_M, plek, handelingen: () => [wat], eerst: () => !ingecheckt,
  };
}

/** De rode knop op een paal. */
function stopknop(bus: RijdendeBus, ik: Plaats, { kanStoppen, drukStop }: Instapknoppen): Bedienbaar | null {
  if (!kanStoppen || bus.stopt() || !bus.los()) return null;
  const hier = naarBus(bus.stand(), ik);
  const { een: [x, y, z], ver } = dichtstbij(bus.soort.stopknoppen, ([kx, , kz]) => Math.hypot(kx - hier.x, kz - hier.z));
  if (ver > PAAL_M || Math.abs(bus.soort.vloerIn(z) - hier.y) > 0.6) return null;
  const plek = () => naarWereld(bus.stand(), { x, y, z });
  return {
    id: `bus-${bus.vertrek.rit}-stop`, naam: 'Stopknop', bereik: PAAL_M, plek,
    handelingen: () => [{ id: 'stop', naam: 'Druk op stop', gebaar: 'drukken', doe: () => drukStop(plek()) }],
  };
}

/** Alles wat je nu bij of in deze bus kunt doen. */
export function busdingen(bus: RijdendeBus, ik: Plaats, knoppen: Instapknoppen): Bedienbaar[] {
  const deur = deurknop(bus, ik, knoppen);
  if (!knoppen.binnen) return deur ? [deur] : [];
  return [deur, lezerknop(bus, ik, knoppen), stopknop(bus, ik, knoppen)].filter((ding) => ding !== null);
}
