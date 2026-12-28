import type { Pandkenmerk, Pandkenmerken } from '../../pand/typen';
import monumenten from './monumenten.json' with { type: 'json' };
import voorkant from './voorkant.json' with { type: 'json' };
import winkels from './winkels.json' with { type: 'json' };

/** Zo begint elk pandnummer in Delft; de bestanden bewaren alleen wat erachter komt. */
const DELFT = '05031';
const nummer = (kort: number) => DELFT + String(kort).padStart(11, '0');

/**
 * Hoe de voorgevel van een rijksmonument eruitziet, gelezen uit de beschrijving in het monumentenregister.
 * Vernieuwen: `scripts/omgeving/monumenten.py`.
 */
const REGISTER = new Map(
  (monumenten as { panden: number[]; kenmerk: Omit<Pandkenmerk, 'herkomst'> }[])
    .flatMap(({ panden, kenmerk }) => panden.map((kort) => [kort, kenmerk] as const)),
);

/** Hier zit volgens de BAG een winkel of horeca in. */
const WINKELS = new Set(winkels);

/**
 * Welke gevels van elk huis van voor 1946 in het centrum en in Hof van Delft aan straat liggen, de kant met de voordeur eerst. Gemeten
 * met de BAG, de BGT en de straatnamen van het wegenbestand. Vernieuwen: `scripts/omgeving/voorkant.py`.
 */
export const BINNENSTAD: Pandkenmerken = Object.fromEntries(
  Object.entries(voorkant).flatMap(([richtingen, panden]) => panden.map((kort): [string, Pandkenmerk] => {
    const register = REGISTER.get(kort);
    const kenmerk = { ...register, winkel: WINKELS.has(kort), voor: richtingen.split(',').map(Number) };
    return [nummer(kort), { ...kenmerk, herkomst: register ? 'bron' : 'geschat' }];
  })),
);
