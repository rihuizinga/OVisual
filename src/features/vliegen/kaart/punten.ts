import type { Coordinaat } from '@/services/ov/types';
import { STARTPLEKKEN, type Startplek, type Startsoort } from '@/lib/3d/wereld/waar/startplekken';
import plaatsen from './plaatsen.json';

/** Iets op de kaart dat je kunt kiezen. */
export interface Kaartpunt {
  id: string;
  naam: string;
  /** Zo staat het op de kaart; daar is weinig ruimte. */
  kort: string;
  soort: Startsoort | 'vliegen';
  plek: Coordinaat;
  /** Wat het is, bij het punt zelf en voor een schermlezer. */
  uitleg: string;
  /** Hier kun je lopen. Zonder kun je er alleen vliegen. */
  start: Startplek | null;
}

const SOORT: Record<Startsoort, string> = {
  station: 'Station', plein: 'Plein', gracht: 'Gracht', kerk: 'Kerk', molen: 'Molen', gebouw: 'Gebouw',
};

const startpunt = (start: Startplek): Kaartpunt => {
  const { id, naam, soort, station, opKaart } = start;
  const uitleg = soort === 'station' ? SOORT.station : `${SOORT[soort]} in ${station.naam.replace(/ (Centraal|HS)$/, '')}`;
  return { id, naam, kort: soort === 'station' ? station.naam : naam, soort, plek: opKaart, uitleg, start };
};

export const vliegpunt = (naam: string, plek: Coordinaat): Kaartpunt =>
  ({ id: `vlieg:${naam}`, naam, kort: naam, soort: 'vliegen', plek, uitleg: 'Hier kun je vliegen, nog niet lopen', start: null });

const VLIEGPUNTEN = [...plaatsen].sort((a, b) => Number(b.groot ?? false) - Number(a.groot ?? false))
  .map(({ naam, plek }) => vliegpunt(naam, plek));

/** Op de kaart van het hele land passen er zo'n vijftien: liever Groningen dan Appingedam. Delft hebben we het verst uitgewerkt. */
const VOORAAN = ['Delft', 'Amsterdam', ...plaatsen.filter(({ groot }) => groot).map(({ naam }) => naam)];
const GROTE_STATIONS = VOORAAN.flatMap((naam) => STARTPLEKKEN.find(({ station }) => station.naam.startsWith(naam)) ?? []);

/** Belangrijkste eerst: past niet alles op de kaart, dan valt het laatste weg tot je inzoomt. */
export const PUNTEN: readonly Kaartpunt[] = [...[...new Set([...GROTE_STATIONS, ...STARTPLEKKEN])].map(startpunt), ...VLIEGPUNTEN];

const kaal = (tekst: string) => tekst.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const HOOGSTENS = 14;

/** Zoekt op naam: eerst wat zo begint, dan een woord erin of iets in die stad, dan waar het ergens middenin staat. */
export function zoekPunten(tekst: string): Kaartpunt[] {
  const vraag = kaal(tekst);
  if (!vraag) return [];
  const raak = ({ naam, kort, start }: Kaartpunt) => {
    const [heel, los] = [kaal(naam), kaal(kort)];
    if (heel.startsWith(vraag) || los.startsWith(vraag)) return 0;
    if (heel.includes(` ${vraag}`) || (start && kaal(start.station.naam).startsWith(vraag))) return 1;
    return heel.includes(vraag) ? 2 : 3;
  };
  return PUNTEN.map((punt) => ({ punt, rang: raak(punt) })).filter(({ rang }) => rang < 3)
    .sort((a, b) => a.rang - b.rang).slice(0, HOOGSTENS).map(({ punt }) => punt);
}

/** Waar de naam staat: naast het punt, of weggelaten omdat er geen plek voor is. */
export type Naamkant = 'rechts' | 'links' | 'geen';
/** Maat van een knop op de kaart: zo groot als je vinger, met de naam ernaast. */
const [KNOP_PX, LETTER_PX] = [44, 7.5];
/** In het oosten staat de naam liever links, anders valt hij van je scherm. */
const OOST = 6.2;

/** Gebouwen in een stad staan dicht op elkaar: liever een teken zonder naam dan helemaal niets. */
function kanten({ plek, soort }: Kaartpunt): Naamkant[] {
  const naast: Naamkant[] = plek.lng > OOST ? ['links', 'rechts'] : ['rechts', 'links'];
  return soort === 'station' || soort === 'vliegen' ? naast : [...naast, 'geen'];
}

/** Welke punten er bij deze vergroting op passen zonder over elkaar te vallen. `opBeeld` geeft pixels vanaf een vaste hoek. */
export function kiesPassend(
  punten: readonly Kaartpunt[], opBeeld: (plek: Coordinaat) => { x: number; y: number }, gekozen: Kaartpunt | null,
): { punt: Kaartpunt; kant: Naamkant }[] {
  const bezet: { x1: number; x2: number; y: number }[] = [];
  const rij = gekozen ? [gekozen, ...punten.filter(({ id }) => id !== gekozen.id)] : punten;
  return rij.flatMap((punt) => {
    const [{ x, y }, naam] = [opBeeld(punt.plek), punt.kort.length * LETTER_PX];
    const vakBij = (kant: Naamkant) =>
      ({ x1: x - KNOP_PX / 2 - (kant === 'links' ? naam : 0), x2: x + KNOP_PX / 2 + (kant === 'rechts' ? naam : 0), y });
    const vrij = (vak: ReturnType<typeof vakBij>) =>
      !bezet.some((ander) => ander.x1 < vak.x2 && ander.x2 > vak.x1 && Math.abs(ander.y - y) < KNOP_PX);
    const kant = kanten(punt).find((mogelijk) => vrij(vakBij(mogelijk)));
    if (!kant) return [];
    bezet.push(vakBij(kant));
    return [{ punt, kant }];
  });
}
