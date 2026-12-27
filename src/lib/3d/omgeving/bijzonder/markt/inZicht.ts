import { afstandKm } from '@/lib/afstand';
import type { Nabij } from '@/lib/gesprek';
import type { Coordinaat } from '@/services/ov/types';
import type { Plaats } from '../../../wereld/typen';
import * as oudStation from '../oudstation/maten';
import { HUGO } from './kerk/hugo';
import * as kerk from './kerk/maten';
import { PLEKKEN, ZWERM } from './leven/duifstand';
import { BEREIK_KM } from './klinkt';
import { MIDDEN_MARKT, naarMidden, type Standplaats } from './neerzetten';
import { ORGEL } from './orgel/maten';
import { orgelNu } from './orgel/stand';
import * as oudeKerk from './oudekerk/maten';
import * as stadhuis from './stadhuis/maten';
import { KERSTBOOM, NOORDKANT } from './terras/maten';
import { seizoenOp } from './terras/seizoen';

type Zicht = [wat: Nabij, bij: Standplaats, x: number, z: number, ver: number, isEr?: (nu: number) => boolean];

const OUD_STATION: Standplaats = { PLEK: oudStation.HOEK, KIJKT_NAAR: 0 };

/** Waar mensen in Delft het over hebben als ze er vlakbij staan, en tot hoe ver. Een gebouw zie je van verder dan een duif. */
const IN_ZICHT: readonly Zicht[] = [
  ['orgel', kerk, ORGEL.x, ORGEL.z, 14, (nu) => orgelNu(nu).speelt],
  ['hugo', kerk, HUGO.x, HUGO.z, 16],
  ['nieuweKerk', kerk, 0, 0, 50],
  ['oudeKerk', oudeKerk, 0, 0, 45],
  ['stadhuis', stadhuis, 0, 0, 40],
  ['kerstboom', NOORDKANT, KERSTBOOM.x, KERSTBOOM.z, 20, (nu) => seizoenOp(nu).kerstboom],
  ['oudStation', OUD_STATION, 0, 0, 45],
];
const DUIVEN_M = 10;

/** Wat iemand op straat in Delft bij zich in de buurt ziet, in meters rond dit middelpunt. Niets als Delft te ver weg is. */
export function maakStadszicht(midden: Coordinaat) {
  if (afstandKm(kerk.PLEK, midden) > BEREIK_KM) return () => [];
  const plekken = IN_ZICHT.map(([wat, bij, x, z, ver, isEr]) => ({ wat, plek: naarMidden(bij, midden)(x, z), ver, isEr }));
  const duifplek = naarMidden(MIDDEN_MARKT, midden);
  return ({ x, z }: Pick<Plaats, 'x' | 'z'>, nu = Date.now()): Nabij[] => {
    const isBij = ([a, b]: readonly [number, number], ver: number) => Math.hypot(a - x, b - z) < ver;
    const duiven = ZWERM.wakker && ZWERM.plek.some((plek) => isBij(duifplek(...PLEKKEN[plek]!), DUIVEN_M));
    const ziet = plekken.filter(({ plek, ver, isEr }) => isBij(plek, ver) && (isEr?.(nu) ?? true)).map(({ wat }) => wat);
    return duiven ? [...ziet, 'duiven'] : ziet;
  };
}
