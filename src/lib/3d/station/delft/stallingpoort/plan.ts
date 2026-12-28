import type { Punt } from '../../../spoor/spoorpad';
import { rechthoek } from '../../basis/stelsel';
import { KAST_M, POORT_DIEP_M } from '../../poortjes/maten';
import type { Deur } from '../ingang/deuren';
import { draaigatVan, openingHalf } from '../ingang/draaideur/maten';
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

/** Glazen hekken met zwarte palen, van de poortjes tot aan de trappen; daarna sluit het glas van de stalling aan. */
export const HEKKEN: readonly (readonly Punt[])[] = [
  [[RIJ.half + 0.1 + DIKKER_M, RIJ.u], [7.4, RIJ.u], [7.4, 12.7]],
  [[-RIJ.half - 0.1, RIJ.u], [-7.4, RIJ.u], [-7.4, 12.7]],
];

/** Donkere glazen wand over de hele breedte, vlak voor de fietsen, met lichte panelen boven de deuren. Naar foto's van de eigenaar. */
export const GLASWAND = { u: 15, van: -7.4, tot: 7.4, onder: TUSSEN_Y, boven: VLOERDIK_Y, deur: 2.52 } as const;
/** Twee draaideuren recht achter de poortjes, met vast glas ertussen. De maat van de trommels is geschat. */
export const STALLINGDEUREN: readonly Deur[] = [['stalling-oost', 1.75], ['stalling-west', -1.75]].map(([id, v]) => (
  { id: id as string, naam: '', v: v as number, u: GLASWAND.u, uit: 0, soort: 'draai', straal: 1.4, y: TUSSEN_Y }));
export const STALLINGDRAAI: Punt[][] = STALLINGDEUREN.map(draaigatVan);
type Stuk = readonly [number, number];
/** Glas en kozijn tussen en naast de draaideuren, als stukken langs v. */
const [OOST, WEST] = STALLINGDEUREN.map((deur) => [deur.v - openingHalf(deur), deur.v + openingHalf(deur)] as const) as [Stuk, Stuk];
/** Gewone schuifdeur naast de draaideur, voor wie met een rolstoel of kinderwagen komt. Op de foto's staan daar de zuilen voor. */
export const SCHUIFDEUR = { v: 4.05, breed: 1.3 } as const;
const [DEUR_VAN, DEUR_TOT] = [SCHUIFDEUR.v - SCHUIFDEUR.breed / 2, SCHUIFDEUR.v + SCHUIFDEUR.breed / 2];
export const RUITEN: readonly Stuk[] = [
  [GLASWAND.van, WEST[0]], [WEST[1], OOST[0]], [OOST[1], DEUR_VAN], [DEUR_TOT, GLASWAND.tot],
];
/** Lage stalen beugel naast elke draaideur, zodat je er met wielen niet tegenaan rijdt. Aan de oostkant blijft de schuifdeur vrij. */
export const BEUGELS = STALLINGDEUREN.map(({ v, straal }) => (v > 0 ? v + straal + 0.12 : v - straal - 0.3));

/** Midden van elke dubbele vluchtdeur, aan de buitenkanten. */
export const VLUCHTDEUREN = [5.9, -5.4] as const;

/**
 * Vloerbanen in de looprichting: breed grijs met glazen tegeltjes, om en om met smal glad donker. Ze beginnen vlak voor de poortjes;
 * tussen de liften ligt beige terrazzo, op een foto van de eigenaar. De breedtes en het begin zijn geschat.
 */
export const BANEN = { grijs: 1.8, donker: 0.6, van: RIJ.u - 1.9 } as const;

/** Zwarte balk langs de rand van de hal, boven de poortjes; daaroverheen kijk je op straathoogte naar buiten. */
export const BALK = { u: 10.95, van: -12.2, tot: 12.2, onder: -1.5, boven: 0.02 } as const;
