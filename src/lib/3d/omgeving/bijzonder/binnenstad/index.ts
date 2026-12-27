import type { Pandkenmerk, Pandkenmerken } from '../../pand/typen';
import voorkant from './voorkant.json' with { type: 'json' };

/** Zo begint elk pandnummer in Delft; het bestand bewaart alleen wat erachter komt. */
const DELFT = '05031';
const nummer = (kort: number) => DELFT + String(kort).padStart(11, '0');

/**
 * Welke gevels van elk oud huis in de binnenstad aan straat liggen, de kant met de voordeur eerst. Gemeten met de BAG en de BGT; een
 * hoekhuis krijgt zijn deur aan dezelfde kant als de huizen ernaast. Vernieuwen: `scripts/omgeving/voorkant.py`.
 */
export const BINNENSTAD: Pandkenmerken = Object.fromEntries(
  Object.entries(voorkant).flatMap(([richtingen, panden]) => panden.map(
    (kort): [string, Pandkenmerk] => [nummer(kort), { voor: richtingen.split(',').map(Number), herkomst: 'geschat' }],
  )),
);
