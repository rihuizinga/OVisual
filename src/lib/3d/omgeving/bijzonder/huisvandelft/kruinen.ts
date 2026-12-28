import type { Gevelnaam } from './typen';

/** Een getrapte bovenrand: vanaf elke kolom geldt de hoogte ernaast, tot de volgende. */
export interface Kruin {
  gevel: Gevelnaam;
  treden: readonly (readonly [kolom: number, y: number])[];
  eind: number;
  /** Zo ver loopt het betegelde blok achter de rand door naar binnen, in meters. */
  diep: number;
}

/**
 * De daklijn, geschat van twee foto's van de eigenaar. Aan het water drie trapgevels van elk vier vakken: steeds smallere treden met een
 * smal blokje als top. Aan het plein een lage zaagtand die naar het midden zakt. De westkant staat niet op de foto's; die lijkt op oost.
 */
export const KRUINEN: readonly Kruin[] = [
  { gevel: 'noord', diep: 7, eind: 3, treden: [
    [0, 15.4], [0.55, 17.8], [0.95, 19.4], [1.3, 21], [1.75, 19.4], [2.1, 17.8], [2.5, 15.9]] },
  { gevel: 'noord', diep: 7, eind: 7.2, treden: [[3.7, 15.9], [4.25, 17.6], [4.6, 18.6], [4.95, 19.6], [5.35, 21.2], [5.8, 19.6],
    [6.15, 18.6], [6.45, 17.2], [6.8, 15.6]] },
  { gevel: 'noord', diep: 7, eind: 12, treden: [[7.9, 16.2], [8.5, 19.2], [9.05, 21], [10.1, 19.2], [10.6, 17.2], [11.2, 15.4]] },
  { gevel: 'zuid', diep: 7, eind: 5, treden: [
    [0.4, 15.4], [0.8, 18], [1.35, 19.8], [1.8, 21.2], [3, 19.8], [3.5, 18], [4.2, 16.8]] },
  { gevel: 'oost', diep: 2.4, eind: 15.4, treden: [[4, 19.8], [5.2, 19.2], [6.1, 20.2], [7.2, 19.5], [8.3, 21], [9.4, 20.4], [10.6, 19.8],
    [12, 19.2], [13.7, 18.4]] },
  { gevel: 'oost', diep: 2.4, eind: 30, treden: [
    [18.6, 18.4], [19.8, 19.2], [21, 19.8], [22.2, 20.6], [24.2, 19.8], [25.4, 20.4], [26.6, 19.2], [28.4, 18.4]] },
  { gevel: 'west', diep: 2.4, eind: 14, treden: [[3, 18.6], [5, 19.8], [7.4, 20.8], [10.6, 19.4]] },
  { gevel: 'west', diep: 2.4, eind: 32, treden: [[20, 18.6], [22, 19.8], [25, 21], [27, 20], [29, 18.8]] },
];
