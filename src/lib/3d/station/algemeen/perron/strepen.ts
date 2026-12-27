import type { Punt } from '../../../spoor/spoorpad';
import { binnenkant } from '../../vorm';
import { onderbreek, raaktGat, streepNaast, type Vierkant } from './trapgat';

/** Afstand tot de rand van het perron, in meters. */
type Strook = readonly [van: number, tot: number];
const WIT: Strook = [0.86, 0.98];
const GELEIDE: Strook = [1.15, 1.75];
/** Langs een trapgat op een smal perron past de brede geleidelijn niet; daar loopt een smalle door tussen het gat en de witte streep. */
const SMAL: Strook = [1.02, 1.32];
/** Zo ver ligt het midden van het spoor hooguit van de rand. */
const NAAST_SPOOR_M = 2.6;

/** Hetzelfde stukje op een andere afstand van de rand. */
function schuif([a, b, c, d]: Vierkant, van: Strook, naar: Strook): Vierkant {
  const op = (rand: Punt, binnen: Punt, ver: number): Punt => {
    const t = (ver - van[0]) / (van[1] - van[0]);
    return [rand[0] + (binnen[0] - rand[0]) * t, rand[1] + (binnen[1] - rand[1]) * t];
  };
  return [op(a, d, naar[0]), op(b, c, naar[0]), op(b, c, naar[1]), op(a, d, naar[1])];
}

/**
 * De witte streep en de geleidelijn van een perron, om trapgaten heen. Ze liggen alleen langs een rand waar een trein stopt. Is er op
 * de kaart nergens een spoor bij, dan liggen ze overal: liever een streep te veel dan geen.
 */
export function maakStrepen(omtrek: Punt[], gaten: readonly (readonly Punt[])[], totSpoor: (punt: Punt) => number) {
  const randen = binnenkant(omtrek, 0, 1);
  const naastSpoor = randen.flatMap((rand) => onderbreek(rand, ([a, b]) =>
    totSpoor([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) < NAAST_SPOOR_M));
  const leg = (maat: Strook) => (naastSpoor.length > 0 ? naastSpoor : randen).map((rand) => schuif(rand, [0, 1], maat));
  const vrij = (maat: Strook) => leg(maat).flatMap((hoeken) => streepNaast(hoeken, gaten));
  const langsGat = vrij(SMAL).flatMap((hoeken) => onderbreek(hoeken, (stukje) => raaktGat(schuif(stukje, SMAL, GELEIDE), gaten)));
  return { wit: vrij(WIT), geleide: [...vrij(GELEIDE), ...langsGat] };
}
