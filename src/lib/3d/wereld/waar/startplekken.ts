import { maakProjectie } from '@/lib/3d/spoor/wereld';
import type { Stand } from '@/lib/3d/wereld/typen';
import type { Coordinaat } from '@/services/ov/types';
import { STADSDOELEN } from './stadsdoelen';
import stations from './startstations.json' with { type: 'json' };

export type Startsoort = 'station' | 'plein' | 'gracht' | 'kerk' | 'molen' | 'gebouw';
type Punt = readonly [lat: number, lng: number];

/** Een plek waar je in de wereld kunt beginnen. */
export interface Startplek {
  id: string;
  naam: string;
  soort: Startsoort;
  /** De plek hoort bij de wereld rond dit station. */
  station: { id: string; naam: string };
  /** Hier staat de plek op de kaart. */
  opKaart: Coordinaat;
  /** Hier sta je, en hiernaar kijk je. Zonder sta je voor de ingang van het station. */
  sta?: { plek: Punt; kijk: Punt };
}

/** Hier is de plek zelf het doel, niet een gebouw waar je naar kijkt. */
const OPEN: ReadonlySet<Startsoort> = new Set(['plein', 'gracht']);
const coordinaat = ([lat, lng]: Punt): Coordinaat => ({ lat, lng });

/** De stations waar je kunt staan, de grootste eerst. Gemaakt en nagekeken met `scripts/omgeving/startstations.ts`. */
const STATIONS = (stations as [code: string, naam: string, lat: number, lng: number][]).map(([code, naam, lat, lng]): Startplek => ({
  id: code, naam: `Station ${naam}`, soort: 'station', station: { id: code, naam }, opKaart: { lat, lng },
}));

function gebouw(code: string, naam: string, soort: Startsoort, plek: Punt, kijk: Punt): Startplek {
  const { station } = STATIONS.find(({ id }) => id === code)!;
  return { id: `${code}:${naam}`, naam, soort, station, opKaart: coordinaat(OPEN.has(soort) ? plek : kijk), sta: { plek, kijk } };
}

/** Bekende plekken in de stad waar je ook heen kunt lopen. */
function stadsdoel(code: string, naam: string, soort: Startsoort): Startplek {
  const { plek, kijk } = STADSDOELEN[code]!.find((doel) => doel.naam === naam)!;
  return gebouw(code, naam, soort, plek, kijk);
}

/** Op elke plek is de grond en het zicht nagekeken in `startplekken.test.ts`. */
export const STARTPLEKKEN: readonly Startplek[] = [
  ...STATIONS,
  stadsdoel('DT', 'Markt', 'plein'),
  stadsdoel('DT', 'Nieuwe Kerk', 'kerk'),
  stadsdoel('DT', 'Oude Kerk', 'kerk'),
  gebouw('DT', 'Stadhuis Delft', 'gebouw', [52.011489, 4.35912], [52.011489, 4.358493]),
  gebouw('DT', 'Prinsenhof', 'gebouw', [52.012216, 4.355595], [52.012263, 4.354693]),
  gebouw('DT', 'Huis van Delft', 'gebouw', [52.008007, 4.356513], [52.008482, 4.35555]),
  gebouw('DT', 'De Waag', 'gebouw', [52.011262, 4.358356], [52.0112623, 4.3581077]),
  gebouw('DT', 'Molen de Roos', 'molen', [52.013527, 4.35164], [52.0139, 4.35129]),
  gebouw('DT', 'Wijnhaven', 'gracht', [52.010842, 4.357976], [52.0110291, 4.3578006]),
  gebouw('RTD', 'Groot Handelsgebouw', 'gebouw', [51.924115, 4.46893], [51.923343, 4.469163]),
  gebouw('GV', 'Het Strijkijzer', 'gebouw', [52.071567, 4.323652], [52.071567, 4.32428]),
  gebouw('GVC', 'Koninklijke Bibliotheek', 'gebouw', [52.082047, 4.325639], [52.081942, 4.32676]),
  gebouw('ASD', 'Sint-Nicolaaskerk', 'kerk', [52.376908, 4.900436], [52.376548, 4.900827]),
  gebouw('ASD', 'Noord-Zuid-Hollands Koffiehuis', 'gebouw', [52.377847, 4.900511], [52.377586, 4.900272]),
];

export const zoekStartplek = (id: string | undefined) => STARTPLEKKEN.find((plek) => plek.id === id) ?? null;

/** Waar je staat in de wereld rond het station, met je gezicht naar het gebouw. Null als je gewoon bij de ingang begint. */
export function startstand({ sta }: Startplek, midden: Coordinaat): Stand | null {
  if (!sta) return null;
  const [[x, z], [kx, kz]] = [sta.plek, sta.kijk].map(maakProjectie(midden)) as [[number, number], [number, number]];
  return { x, y: 0, z, hoek: Math.atan2(kx - x, z - kz) };
}
