import { meng } from '../../../rekenen/getal';
import { maakToeval } from '../../../rekenen/toeval';
import type { Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis, Stand } from '../../wereld/typen';
import type { Merk } from '../merken';
import { RUIMTE } from '../vorm/maten';
import type { Huurscooter } from './rij';

/** Een stuk stoep waar je een huurscooter mag achterlaten. Ze staan dwars op de lijn, met hun neus naar de weg. */
export interface Parkeerplek {
  naam: string;
  /** Van het midden van de eerste scooter naar het midden van de laatste. */
  lijn: readonly [Punt, Punt];
  hoek: number;
  /** Wie er staat als je aankomt. De rest van de lijn is vrij. */
  begin: readonly (Merk | null)[];
}

/**
 * Plekken die de gemeente voor de binnenstad noemt en die binnen onze wereld vallen: de oostkant van de Westvest bij nummer 143 en 305.
 * In het echt staat er geen bord. De ligging op de stoep, het aantal en de verdeling zijn geschat; zie `docs/scooter.md`.
 */
const DELFT: readonly Parkeerplek[] = [
  { naam: 'Westvest 143', lijn: [[158.96, 43.71], [161.02, 47.6]], hoek: -2.058, begin: ['felyx', 'check', null, 'felyx', 'check'] },
  { naam: 'Westvest 143', lijn: [[163.4, 52.1], [164.62, 54.4]], hoek: -2.058, begin: ['check', 'felyx', null] },
  { naam: 'Westvest 305', lijn: [[214.7, 128.1], [218.6, 128.3]], hoek: Math.PI, begin: ['felyx', null, 'check', 'felyx'] },
];

export const parkeerplekken = (code: string): readonly Parkeerplek[] => (code === 'DT' ? DELFT : []);

/** Zo netjes zet iemand hem neer: een beetje scheef en niet precies op de lijn. */
const [SCHEEF_RAD, VERSCHOVEN_M] = [0.09, 0.07];

/** Eén stand per plaats op de lijn. */
export const plaatsen = ({ lijn: [[x1, z1], [x2, z2]], hoek, begin: { length } }: Parkeerplek): Omit<Stand, 'y'>[] =>
  Array.from({ length }, (_, i) => ({ x: meng(x1, x2, i / (length - 1)), z: meng(z1, z2, i / (length - 1)), hoek }));

/** De scooters die er staan als je aankomt; elke keer dezelfde. */
export function scootersVan(plekken: readonly Parkeerplek[], grond: Straathoogte): Huurscooter[] {
  const toeval = maakToeval(7);
  const wijk = (maat: number) => (toeval() * 2 - 1) * maat;
  return plekken.flatMap((plek, p) => plaatsen(plek).flatMap(({ x, z, hoek }, i): Huurscooter[] => {
    const merk = plek.begin[i];
    if (!merk) return [];
    const [na, naz] = [x + wijk(VERSCHOVEN_M), z + wijk(VERSCHOVEN_M)];
    return [{ id: `scooter-${p}-${i}`, merk, x: na, y: grond(na, naz), z: naz, hoek: hoek + wijk(SCHEEF_RAD) }];
  }));
}

/** Het stuk grond onder een scooter. */
export function vlakVan({ x, z, hoek }: Pick<Stand, 'x' | 'z' | 'hoek'>): Punt[] {
  const [sin, cos] = [Math.sin(hoek), Math.cos(hoek)];
  const { opzij, voor, achter } = RUIMTE;
  return ([[voor, -opzij], [voor, opzij], [-achter, opzij], [-achter, -opzij]] as const)
    .map(([vooruit, rechts]): Punt => [x + sin * vooruit + cos * rechts, z - cos * vooruit + sin * rechts]);
}

/** Je loopt eromheen. */
export const hindernisVan = (scooter: Stand): Hindernis =>
  ({ vlak: vlakVan(scooter), van: scooter.y - 0.2, tot: scooter.y + RUIMTE.hoog });
