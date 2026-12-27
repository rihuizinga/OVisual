import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../../spoor/spoorpad';
import { VOET_M } from '../nagebouwd';

/** Alle maten in meters rond het station: x oost, z zuid. De omtrek komt uit de BAG, de hoogten uit het AHN. */
export const HOEK: Coordinaat = { lat: 52.0066680908203, lng: 4.35638904571533 };

/** Hoe een stuk gevel eruitziet. `vak` en `laag` zijn de gewenste breedte en hoogte van één raamvak. */
export interface Gevelsoort {
  nummer: number;
  vak: number;
  laag: number;
}
/** Kleuren en ramen zijn geschat naar foto's van de eigenaar. */
export const SOORT = {
  hotelglas: { nummer: 0, vak: 2.1, laag: 4.6 },
  steen: { nummer: 1, vak: 1.9, laag: 2.5 },
  wit: { nummer: 2, vak: 1.55, laag: 2.94 },
  kantoorglas: { nummer: 3, vak: 2.7, laag: 7 },
  kantoor: { nummer: 4, vak: 2.7, laag: 3.52 },
  techniek: { nummer: 5, vak: 0.6, laag: 6 },
  /** Dichte steen onder het kantoor, voor waar de straat lager ligt. */
  voet: { nummer: 7, vak: 2.7, laag: VOET_M },
  /** Dichte rand boven de ramen, waar de naam op staat. */
  steenrand: { nummer: 6, vak: 1.9, laag: 1.3 },
} as const satisfies Record<string, Gevelsoort>;

export interface Bouwdeel {
  rand: readonly Punt[];
  /** Binnenplaats, met de hoogte van het dak dat daar ligt. */
  hof?: { rand: readonly Punt[]; y: number };
  /** Van onder naar boven: vanaf welke hoogte welke gevel. De laatste hoogte is de dakrand. */
  gevels: readonly (readonly [van: number, soort: Gevelsoort])[];
  top: number;
}

/** Hotel aan het Van Leeuwenhoekpark, BAG 0503100000036715: een voet van steen rond een hof, met daarop terugliggende witte delen. */
const HOTEL: readonly Bouwdeel[] = [
  {
    rand: [[86.7, 4.1], [66.5, 18.3], [67.3, 21.4], [81.4, 81.2], [118.1, 64.1]],
    hof: { rand: [[89.5, 35.5], [79, 37], [85.5, 59.5], [97.5, 54.5]], y: 6 },
    gevels: [[0, SOORT.hotelglas], [4.6, SOORT.steen], [17, SOORT.steenrand]], top: 18.3,
  },
  { rand: [[87, 8.9], [69.6, 21.2], [72.6, 33.6], [94.4, 25.2]], gevels: [[18.3, SOORT.wit]], top: 33 },
  { rand: [[110, 53], [83.6, 64.4], [85.8, 75], [114, 62]], gevels: [[18.3, SOORT.wit]], top: 27.1 },
  { rand: [[94.4, 25.2], [87.4, 27.9], [97.5, 54.5], [107, 48.5], [105, 42]], gevels: [[18.3, SOORT.steen]], top: 21 },
];

/** Kantoorblok ten zuiden van de tuin, BAG 0503100000036329: twee hoge glazen lagen, daarboven steen, open naar het zuiden. */
const KANTOOR: readonly Bouwdeel[] = [
  {
    rand: [[22.5, 51.3], [-20.7, 84], [-13.6, 114.4], [35.6, 101.5]],
    gevels: [[-VOET_M, SOORT.voet], [0, SOORT.kantoorglas]], top: 7,
  },
  {
    rand: [[22.5, 51.3], [-20.7, 84], [-17.6, 97.3], [-1.5, 93.3], [-1.5, 86], [13, 83], [18, 96.8], [33.4, 92.8]],
    gevels: [[7, SOORT.kantoor]], top: 24.6,
  },
  { rand: [[-1.5, 93.3], [-17.6, 97.3], [-13.6, 114.4], [1.5, 110.4]], gevels: [[7, SOORT.kantoor]], top: 17.6 },
  { rand: [[33.4, 92.8], [18, 96.8], [20.3, 105.5], [35.6, 101.5]], gevels: [[7, SOORT.kantoor]], top: 17.6 },
  { rand: [[21.6, 57.2], [5, 69.8], [8.2, 81.8], [24.2, 67.4]], gevels: [[24.6, SOORT.techniek]], top: 29.8 },
];
export const BOUWDELEN: readonly Bouwdeel[] = [...HOTEL, ...KANTOOR];

/** Naam van het hotel in kleine witte letters: hoog op de voet, en boven de ingang aan de kant van het station. */
export const NAAM = 'the social hub';
export const NAAMBORDEN = [
  { a: [66.5, 18.3], b: [81.4, 81.2], langs: 5.6, y: 17.15, hoog: 1 },
  { a: [66.5, 18.3], b: [81.4, 81.2], langs: 9.5, y: 4.19, hoog: 0.4 },
  { a: [86.7, 4.1], b: [66.5, 18.3], langs: 19.5, y: 17.15, hoog: 1 },
] as const satisfies readonly { a: Punt; b: Punt; langs: number; y: number; hoog: number }[];
