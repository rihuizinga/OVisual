import { werkplekken } from '@/lib/leven/werkplekken';
import { PLEKKEN } from '@/lib/leven/wegen';
import type { Coordinaat } from '@/services/ov/types';
import type { Pleksoort, Zoekplek } from '@/services/omgeving/zoekkaart';
import { STARTPLEKKEN, type Startplek, type Startsoort } from '@/lib/3d/wereld/waar/startplekken';

/** Iets op de kaart dat je kunt kiezen. */
export interface Kaartpunt {
  id: string;
  naam: string;
  /** Zo staat het op de kaart; daar is weinig ruimte. */
  kort: string;
  soort: Startsoort | Pleksoort | 'adres';
  plek: Coordinaat;
  /** Wat het is, bij het punt zelf en voor een schermlezer. */
  uitleg: string;
  /** Hier kun je meteen beginnen. */
  start: Startplek | null;
}

/** De stad waar je rondloopt. Andere steden komen pas op de kaart als ze af zijn. */
export const STAD = { code: 'DT', naam: 'Delft', midden: { lat: 52.0067, lng: 4.3565 } } as const;
export const GRENS = { zuid: 51.965, west: 4.318, noord: 52.034, oost: 4.41 } as const;

export const inDeStad = ({ lat, lng }: Coordinaat) =>
  lat > GRENS.zuid && lat < GRENS.noord && lng > GRENS.west && lng < GRENS.oost;

export const SOORTNAAM: Record<Kaartpunt['soort'], string> = {
  station: 'Station', plein: 'Plein', kerk: 'Kerk', gebouw: 'Gebouw', adres: 'Adres',
  pakket: 'Pakketpunt', brievenbus: 'Brievenbus', container: 'Afvalcontainer', supermarkt: 'Supermarkt',
  winkel: 'Winkel', eten: 'Eten en drinken', apotheek: 'Drogist of apotheek', zorg: 'Zorg', geld: 'Bank',
  hotel: 'Hotel', uitje: 'Uitje', sport: 'Sport', school: 'School', auto: 'Auto',
  overheid: 'Loket of station',
};

const startpunt = (start: Startplek): Kaartpunt => {
  const { id, naam, soort, station, opKaart } = start;
  return { id, naam, kort: soort === 'station' ? station.naam : naam, soort, plek: opKaart, uitleg: SOORTNAAM[soort], start };
};

export const STARTPUNTEN: readonly Kaartpunt[] = STARTPLEKKEN.filter(({ station }) => station.id === STAD.code).map(startpunt);

/** Onderaan de brede trap, op het plein. */
export const BIEB: Kaartpunt = {
  id: 'uitje:Bibliotheek TU Delft', naam: 'TU Library', kort: 'TU Library', soort: 'uitje',
  plek: PLEKKEN.bieb.plek, uitleg: 'Bibliotheek TU Delft · Hoofdingang', start: null,
};

/** Leuk om heen te gaan, maar te ver van het station om er meteen te beginnen: de straten komen er pas als je er bent. */
const LEUK_VERDEROP: readonly Kaartpunt[] = ([
  ['EWI-toren', 51.998763, 4.373171],
  ['3D-straattekening', 52.009003, 4.364004],
] as const).map(([naam, lat, lng]) => ({
  id: `uitje:${naam}`, naam, kort: naam, soort: 'uitje', plek: { lat, lng }, uitleg: SOORTNAAM.uitje, start: null,
}));

export const WERK: readonly Kaartpunt[] = werkplekken.map(([naam, kort, soort, lat, lng, , uitleg]) => ({
  id: 'werk:' + naam, naam, kort, soort, plek: { lat, lng }, uitleg: kort + ' · ' + uitleg, start: null,
}));

/** Dit staat altijd op de kaart. */
export const VASTE_PUNTEN: readonly Kaartpunt[] = [BIEB, ...STARTPUNTEN, ...LEUK_VERDEROP, ...WERK];

export function zoekpunt({ soort, naam, adres, plek }: Zoekplek): Kaartpunt {
  const wat = SOORTNAAM[soort];
  return {
    id: `${soort}:${plek.lat},${plek.lng}:${naam}`, naam: naam || wat,
    kort: soort === 'pakket' ? naam.replace(/ pakket.*/, '') : naam || wat,
    soort,
    plek, uitleg: [soort === 'pakket' ? '' : naam && wat, adres].filter(Boolean).join(', '), start: null,
  };
}

export const adrespunt = (naam: string, plek: Coordinaat): Kaartpunt =>
  ({ id: `adres:${naam}`, naam, kort: naam, soort: 'adres', plek, uitleg: SOORTNAAM.adres, start: null });

/** Waar de naam staat: naast het punt, of weggelaten omdat er geen plek voor is. */
export type Naamkant = 'rechts' | 'links' | 'geen';
/** Maat van een knop op de kaart: zo groot als je vinger, met de naam ernaast. */
const [KNOP_PX, LETTER_PX] = [44, 7.5];

/** Plekken in een stad staan dicht op elkaar: liever een teken zonder naam dan helemaal niets. */
const KANTEN: readonly Naamkant[] = ['rechts', 'links', 'geen'];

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
    const kant = KANTEN.find((mogelijk) => vrij(vakBij(mogelijk)));
    if (!kant) return [];
    bezet.push(vakBij(kant));
    return [{ punt, kant }];
  });
}
