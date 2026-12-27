import type { Punt } from '../../spoor/spoorpad';
import type { Vloer } from '../../wereld/typen';
import type { Rijstand } from '../binnen/ligging';
import type { Busweg } from '../weg/busweg';

/** Rechts of links van het voertuig, met je gezicht naar voren. */
export type Kant = 1 | -1;

export interface Deurmaat {
  van: number;
  tot: number;
  /** Zonder kant zit hij rechts. */
  kant?: Kant;
}

export interface Voertuigstoel {
  x: number;
  z: number;
  /** Vloer onder je voeten als je er zit; op een wielkast is dat hoger. */
  vloer: number;
  /** Kijkt hij naar achteren? */
  terug?: boolean;
}

/** De deuren aan één kant, met hun nummer. */
export const deurenAan = ({ deuren }: Pick<Voertuigsoort, 'deuren'>, kant: Kant) =>
  deuren.flatMap((deur, i) => ((deur.kant ?? 1) === kant ? [{ ...deur, i }] : []));

/** Iets waar je niet doorheen loopt. */
export interface Blok { x0: number; x1: number; z0: number; z1: number; van: number; tot: number }

export interface Vloerdeel {
  id: string;
  soort: Vloer['soort'];
  vlak: Punt[];
  hoogte: (z: number) => number;
}

/** Alles wat het rijden, lopen en instappen van een voertuig moet weten. Alleen maten; het beeld staat er los van. */
export interface Voertuigsoort {
  naam: 'bus' | 'tram';
  lang: number;
  /** Halve breedte van buiten en van binnen. */
  half: number;
  binnen: number;
  dak: number;
  plafond: number;
  vloer: number;
  /** De deuren die open kunnen. Bij een halte gaan alleen die aan de kant van de stoep open. */
  deuren: readonly Deurmaat[];
  /** Van voor naar achter, aan elke kant dezelfde. */
  deurnamen: readonly string[];
  /** Zoveel zakt de kant van de stoep bij een halte; 0 als hij niet knielt. */
  kniel: number;
  /** Van het punt dat de weg volgt tot de voorkant. */
  neus: number;
  /** Hier komt hij in beeld, in meters langs zijn weg. */
  begin: number;
  /** Hoe hij op zijn weg ligt als hij zo ver is. */
  standOp: (weg: Busweg, langs: number) => Rijstand & { stuur: number };
  vloeren: readonly Vloerdeel[];
  /** Vloerhoogte op een plek in het gangpad. */
  vloerIn: (z: number) => number;
  blokken: readonly Blok[];
  stoelen: readonly Voertuigstoel[];
  lezers: readonly { x: number; z: number; deur: number }[];
  lezerY: number;
  stopknoppen: readonly (readonly [number, number, number])[];
  bestuurder: { x: number; z: number; zit: number };
  /** Afgesloten vakken voor de bestuurder: links van `rechts`, tussen `van` en `tot`. */
  cabines: readonly { rechts: number; van: number; tot: number }[];
  /** Tot hier zit je vlak achter een wand; daar zie je weinig. */
  achterWand: number;
}
