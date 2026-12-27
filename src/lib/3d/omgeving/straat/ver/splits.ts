import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie } from '../../../spoor/wereld';
import type { Buitenspullen } from '../../spullen';
import type { Kaartstuk } from '../kaart/leesKaart';

/** Halve maat van de stationskaart in meters, iets ruimer dan `STRAAL` op de server. Wat die raakt, hoort bij het station. */
const [STATION_X, STATION_Z] = [344, 358];

type Plek = readonly [lat: number, lng: number];

/**
 * Bij het station, of verderop zoals het oude centrum? Elk stuk wordt in precies één van de twee getekend. Een gracht loopt vaak van het
 * ene naar het andere; verderop staat hij er dan bij als `elders`, want daar liggen bruggen en kades eraan.
 */
export function splitsKaart(stukken: readonly Kaartstuk[], midden: Coordinaat) {
  const naar = maakProjectie(midden);
  const raakt = ({ randen: [rand = []] }: Kaartstuk) => {
    const plekken = rand.map(([lat, lng]) => naar([lat, lng]));
    const [xen, zen] = [plekken.map(([x]) => x), plekken.map(([, z]) => z)];
    return Math.min(...xen) < STATION_X && Math.max(...xen) > -STATION_X && Math.min(...zen) < STATION_Z && Math.max(...zen) > -STATION_Z;
  };
  const steektUit = ({ hoogte, randen: [rand = []] }: Kaartstuk) => hoogte === 0 && rand.some(([lat, lng]) => {
    const [x, z] = naar([lat, lng]);
    return Math.abs(x) > STATION_X || Math.abs(z) > STATION_Z;
  });
  const uit: { bij: Kaartstuk[]; verderop: Kaartstuk[] } = { bij: [], verderop: [] };
  for (const stuk of stukken) uit[raakt(stuk) ? 'bij' : 'verderop'].push(stuk);
  if (uit.verderop.length > 0) uit.verderop.push(...uit.bij.filter(steektUit).map((stuk) => ({ ...stuk, elders: true as const })));
  return uit;
}

export function splitsSpullen(spullen: Buitenspullen, midden: Coordinaat): { bij: Buitenspullen; verderop: Buitenspullen } {
  const naar = maakProjectie(midden);
  const dichtbij = ([lat, lng]: Plek) => {
    const [x, z] = naar([lat, lng]);
    return Math.abs(x) < STATION_X && Math.abs(z) < STATION_Z;
  };
  const deel = (kies: (plek: Plek) => boolean): Buitenspullen =>
    Object.fromEntries(Object.entries(spullen).map(([soort, plekken]) => [soort, plekken.filter(kies)]));
  return { bij: deel(dichtbij), verderop: deel((plek) => !dichtbij(plek)) };
}
