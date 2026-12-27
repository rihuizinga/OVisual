import type { Punt } from '../../../spoor/spoorpad';
import { rechthoek } from '../../basis/stelsel';
import type { Deur } from '../ingang/deuren';
import { draaigatVan } from '../ingang/draaideur/maten';

/** De westwand van de hal. */
export const WEST_V = -20.2;

/**
 * Ingang van de gemeente in de westwand: een liggend ovaal dat onderaan door de vloer wordt afgesneden. Vorm en volgorde komen van foto's
 * van de eigenaar. De landelijke registratie van adressen (BAG) zet het kantoor aan deze kant van het gebouw. Maten en plek zijn geschat.
 */
export const BOOG = { u: -9, half: 4, midden: 1.1, hoog: 2.2 } as const;
/** De ruimte erachter. */
export const RUIMTE = { van: -13.2, tot: -4.8, west: -26.9, hoog: 3.5 } as const;
/** Hier staat de glazen pui, zo ver in de boog dat de draaideur er helemaal in past. */
export const PUI_V = WEST_V - 1.5;
/** Tot hier ligt het bordes; daarna begint de gemeentehal. */
export const NAAD_V = -25.4;

/** Onderkant en bovenkant van de opening op deze plek langs de wand; ernaast vallen ze samen. `extra` maakt de boog groter. */
export function boogrand(u: number, extra = 0): readonly [onder: number, boven: number] {
  const deel = Math.max(0, 1 - ((u - BOOG.u) / (BOOG.half + extra)) ** 2);
  const hoogte = (BOOG.hoog + extra) * Math.sqrt(deel);
  return [Math.max(0, BOOG.midden - hoogte), BOOG.midden + hoogte];
}

const DRAAI: Deur = { id: 'gemeente', naam: 'Gemeente Delft', v: PUI_V, u: BOOG.u - 0.8, uit: 90, soort: 'draai', straal: 1.5 };
/** Rechts van het midden een draaideur, links ervan een gewone deur. */
export const GEMEENTEDEUREN: readonly Deur[] = [
  DRAAI,
  { ...DRAAI, id: 'gemeente-gewoon', naam: '', u: BOOG.u + 1.8, soort: 'gewoon' },
];
const DRAAIGAT: Punt[] = draaigatVan(DRAAI);
/**
 * Het bordes achter de pui is een eigen vloer. Lag aan beide kanten van de draaideur dezelfde vloer, dan vond de routezoeker de weg
 * naar buiten niet.
 */
export const BORDES = { vlak: rechthoek(NAAD_V, RUIMTE.van, PUI_V, RUIMTE.tot), gaten: [DRAAIGAT] };
/** Hier ligt de loopvloer van de hal niet. */
export const GEMEENTEGATEN: Punt[][] = [DRAAIGAT, rechthoek(-27, RUIMTE.van, PUI_V, RUIMTE.tot)];
/** Hier ligt de zichtbare vloer van de hal niet: dit stukje hoort al bij de gemeentehal. */
export const GEMEENTEVLOER: Punt[] = rechthoek(-26.99, RUIMTE.van, NAAD_V, RUIMTE.tot);
