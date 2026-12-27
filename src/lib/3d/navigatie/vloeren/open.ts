import type { Terreindeel, Wegdeel } from '../../../wegen/grond';
import type { Vloer } from '../../wereld/typen';
import type { Straatkaart } from './straatvloeren';

/** Zo begint de naam van gras, een erf, een berm of de trambaan: grond waar je mag lopen, maar waar een route liever omheen gaat. */
export const OPEN = 'open:';
export const isOpenGrond = ({ vloer: { id } }: { vloer: Pick<Vloer, 'id'> }): boolean => id.startsWith(OPEN);

/** Een haar lager dan de straat, zodat elke andere vloer voorgaat. */
const LAGER_M = 0.005;

/** Gebouwen, water en treinspoor zijn geen grond. Een muurtje op de kaart is in beeld een platte rand: daar stap je overheen. */
const GROND = new Set<Terreindeel['laag']>(['begroeid', 'onbegroeid', 'weg', 'oever', 'eiland', 'muur']);
const SPOOR = /^(spoorbaan|overweg)$/;
/** Deze liggen net als de rijbaan een stoeprand lager. */
const LAAG = /^(rijbaan|OV-baan|baan voor)/;
const NAAM = 'open grond';

export const isOpen = ({ functie }: Pick<Wegdeel, 'functie'>): boolean => functie?.startsWith(NAAM) === true;

/** Alle grond die geen stoep of weg is, als wegdeel met een eigen functie. `al`: hier ligt al een andere vloer. */
export function openGrond(kaart: Straatkaart, al: readonly Wegdeel[]): Wegdeel[] {
  const bezet = new Set(al.map(({ randen }) => randen));
  const grond = kaart.terrein.filter(({ laag, functie, hoogte, randen }) =>
    hoogte === 0 && GROND.has(laag) && !SPOOR.test(functie ?? '') && !bezet.has(randen));
  const baan = kaart.wegdelen.filter(({ functie }) => functie === 'OV-baan');
  return [...grond, ...baan].map(({ functie, oppervlak, hoogte, randen }): Wegdeel => ({
    soort: 'voetgebied', verharding: null, functie: LAAG.test(functie ?? '') ? `${NAAM}, laag` : NAAM, oppervlak, hoogte, randen,
  }));
}

export const hoogteOpen = ({ functie }: Pick<Wegdeel, 'functie'>, rijbaan: number): number =>
  (functie === NAAM ? 0 : rijbaan) - LAGER_M;
