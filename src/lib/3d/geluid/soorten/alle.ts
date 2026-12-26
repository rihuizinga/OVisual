import { AANRAKEN } from './aanraken';
import { BUITEN } from './buiten';
import { MENSEN } from './mensen';
import { STATION } from './station';
import { VERVOER } from './vervoer';
import { WINKEL } from './winkel';
import { WEER } from './weer';
import type { Soort } from './soort';

const ALLE = { ...STATION, ...WINKEL, ...VERVOER, ...BUITEN, ...AANRAKEN, ...MENSEN, ...WEER };

type Kortnaam = {
  [Naam in keyof typeof ALLE]: (typeof ALLE)[Naam]['aard'] extends 'kort' ? Naam : never
}[keyof typeof ALLE];

export type Soortnaam = keyof typeof ALLE;
/** Klinkt één keer, met `speel`. */
export type Kortsoort = Kortnaam;
/** Hoort bij iets dat er langer is, met `voegToe` of `volg`. */
export type Doorlopendsoort = Exclude<Soortnaam, Kortnaam>;

export const SOORTEN: Record<Soortnaam, Soort> = ALLE;
export const GROEPEN = {
  Station: STATION, Winkels: WINKEL, Vervoer: VERVOER, Buiten: BUITEN, Aanraken: AANRAKEN,
  Mensen: MENSEN, 'Weer en feest': WEER,
};
