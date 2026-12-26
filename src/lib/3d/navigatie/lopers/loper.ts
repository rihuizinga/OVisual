import type { Loopwensen, Plaats } from '../../wereld/typen';
import type { Omstander } from './drukte';
import type { Liftrit } from './liftrit';
import type { Poortgang } from './poorten';

/** Iemand die een route loopt. `volgRoute` werkt plek, hoek en snelheid bij. */
export interface Loper extends Omstander {
  route: readonly Plaats[];
  /** Punt van de route waar iemand nu naartoe loopt. */
  volgende: number;
  /** Loopsnelheid waar iemand naar streeft, in meters per seconde. */
  tempo: number;
  /** Kijkrichting: 0 is noord, rechtsom. */
  hoek: number;
  /** Seconden zonder vooruitgang. */
  stil: number;
  /** Achter een hoek blijven haken: eerst terug naar het vorige punt van de route. */
  terug: boolean;
  /** Hoe vaak iemand op weg naar dit doel al een nieuwe route nodig had. */
  omwegen: number;
  /** Hoelang iemand niet dichter bij zijn volgende punt komt, ook als hij wel beweegt, zoals heen en weer voor een vol poortje. */
  hapert: { punt: number; dichtst: number; sec: number };
  /** Bezig met een lift: roepen, wachten, instappen, meerijden of uitstappen. */
  lift: Liftrit | null;
  /** In de rij voor een poortje, of er doorheen aan het lopen. */
  poort?: Poortgang | null;
  /** Gelden ook als iemand onderweg een andere route zoekt. */
  wensen?: Loopwensen;
}

/** `vast`: ook een nieuwe route hielp niet; kies een ander doel. */
export type Voortgang = 'onderweg' | 'klaar' | 'vast';

export const STRAAL_M = 0.3;

export const beginRoute = (plek: Plaats, route: readonly Plaats[], tempo = 1.35, hoek = 0, wensen?: Loopwensen): Loper => ({
  plek, route, volgende: 1, tempo, hoek, vx: 0, vz: 0, stil: 0, terug: false, omwegen: 0,
  hapert: { punt: 0, dichtst: Infinity, sec: 0 }, lift: null, wensen,
});

/** Recht omhoog of omlaag van het vorige punt naar dit punt. */
export function isLiftstuk(route: readonly Plaats[], welke: number): boolean {
  const [van, naar] = [route[welke - 1], route[welke]];
  return van !== undefined && naar !== undefined && Math.hypot(naar.x - van.x, naar.z - van.z) < 0.8 && Math.abs(naar.y - van.y) > 1.5;
}
