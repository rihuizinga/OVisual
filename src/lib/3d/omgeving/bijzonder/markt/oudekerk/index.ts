import type { Metselaar } from '../vorm/metselaar';
import { bouwBeuk, bouwDwarsschip, bouwKapellen, bouwKoren, bouwSchip, bouwZuidarm } from './kerk';
import { BEUKEN } from './maten';
import { bouwKroon, bouwTorenzijde } from './toren';

export { KIJKT_NAAR, PLEK } from './maten';

/** De Oude Kerk met haar scheve toren, in stukjes. */
export const STAPPEN: readonly ((m: Metselaar, fijn: boolean) => void)[] = [
  ...[0, 90, 180, 270].map((graden) => (m: Metselaar, fijn: boolean) => bouwTorenzijde(m, graden, fijn)),
  bouwKroon, bouwSchip,
  ...BEUKEN.map((beuk) => (m: Metselaar, fijn: boolean) => bouwBeuk(m, beuk, fijn)),
  bouwKoren, bouwDwarsschip, bouwZuidarm, bouwKapellen,
];
