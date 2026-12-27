import type { Punt } from '../../../spoor/spoorpad';
import { rechthoek } from '../../basis/stelsel';
import { KAST_M, POORT_DIEP_M } from '../../poortjes/maten';
import { TUSSEN_Y, VLOERDIK_Y } from '../plan';

/**
 * Tweede rij poortjes: op de tussenverdieping, tussen de perrontrappen en de fietsenstalling. Naar een foto van de eigenaar; maten en de
 * precieze plek zijn geschat. Wie ervoor staat kijkt naar het zuiden: spoor 1 en 2 liggen dan links, 3 en 4 rechts.
 */
export const RIJ = { u: 11.3, y: TUSSEN_Y, half: 2.5, aantal: 5 } as const;

/** Vijf even brede doorgangen; opzij telt van links naar rechts voor wie naar de stalling loopt. */
export const DOORGANGEN = Array.from({ length: RIJ.aantal }, (_, i) => [i - RIJ.half, i - RIJ.half + 1] as const);

/** Onder elke doorgang ligt een eigen vloer; daar is de tussenverdieping open. */
export const POORTGATEN: Punt[][] = DOORGANGEN.map(([a, b]) =>
  rechthoek(-b + KAST_M / 2, RIJ.u - POORT_DIEP_M, -a - KAST_M / 2, RIJ.u + POORT_DIEP_M));

/** De linkerkast is dikker dan de rest: zoveel steekt hij verder uit. */
export const DIKKER_M = 0.2;

/** Onder de dikke kast ligt geen vloer om op te lopen. */
export const KASTGAT: Punt[] = rechthoek(RIJ.half + 0.1, RIJ.u - 0.875, RIJ.half + 0.15 + DIKKER_M, RIJ.u + 0.875);

/** Zwarte hekken van de poortjes tot aan de trappen; daarna sluit het glas van de stalling aan. */
export const HEKKEN: readonly (readonly Punt[])[] = [
  [[RIJ.half + 0.1 + DIKKER_M, RIJ.u], [7.4, RIJ.u], [7.4, 12.7]],
  [[-RIJ.half - 0.1, RIJ.u], [-7.4, RIJ.u], [-7.4, 12.7]],
];

/** Donkere glazen wand vlak voor de fietsen. Links ernaast, voor wie uit de poortjes komt, loop je de stalling in. */
export const GLASWAND = { u: 15, van: -4.4, tot: 4, onder: TUSSEN_Y, boven: VLOERDIK_Y, deur: 2.25 } as const;
/** Midden van elke dubbele vluchtdeur. */
export const VLUCHTDEUREN = [2.2, -1.4] as const;

/** Vloerbanen in de looprichting: breed grijs met glazen tegeltjes, om en om met smal glad donker. De breedtes zijn geschat. */
export const BANEN = { grijs: 1.8, donker: 0.6, van: -2.6 } as const;

/** Zwarte balk langs de rand van de hal, boven de poortjes; daaroverheen kijk je op straathoogte naar buiten. */
export const BALK = { u: 10.95, van: -12.2, tot: 12.2, onder: -1.5, boven: 0.02 } as const;
