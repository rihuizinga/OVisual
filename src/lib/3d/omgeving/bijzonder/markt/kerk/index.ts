import type { Metselaar } from '../vorm/metselaar';
import type { Stap } from '../vorm/stap';
import { bouwAanbouw, bouwKoor, bouwKooreind, bouwKoorzijde } from './koor';
import { bouwHugo, bouwSokkel } from './hugo';
import { ZIJBEUKEN } from './maten';
import { bouwDwarsschip, bouwSchip, bouwZijbeuk } from './schip';
import { bouwDonkereAchtkant, bouwLichteAchtkant, bouwSpits, bouwTorenzijde, bouwVierkant } from './toren';

export { KIJKT_NAAR, PLEK } from './maten';

/** De Nieuwe Kerk in stukjes, zodat er tussendoor beelden getekend kunnen worden. */
export const STAPPEN: readonly Stap[] = [
  ...[0, 90, 180, 270].map((graden) => (m: Metselaar, fijn: boolean) => bouwTorenzijde(m, graden, fijn)),
  bouwVierkant, bouwLichteAchtkant, bouwDonkereAchtkant, bouwSpits,
  ...ZIJBEUKEN.map((beuk) => (m: Metselaar, fijn: boolean) => bouwZijbeuk(m, beuk, fijn)),
  bouwSchip, bouwDwarsschip, bouwKoor,
  ...[-1, 1].map((kant) => (m: Metselaar, fijn: boolean) => bouwKoorzijde(m, kant, fijn)),
  bouwKooreind, bouwAanbouw, bouwSokkel, bouwHugo,
];
