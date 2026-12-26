import type { Metselaar } from '../vorm/metselaar';
import { bouwAanbouw, bouwKoor } from './koor';
import { bouwDwarsschip, bouwSchip, bouwZijbeuken } from './schip';
import { bouwDonkereAchtkant, bouwLichteAchtkant, bouwSpits, bouwVierkant } from './toren';

export { KIJKT_NAAR, PLEK } from './maten';

/** De Nieuwe Kerk in stukjes, zodat er tussendoor beelden getekend kunnen worden. */
export const STAPPEN: readonly ((m: Metselaar, fijn: boolean) => void)[] = [
  bouwVierkant, bouwLichteAchtkant, bouwDonkereAchtkant, bouwSpits, bouwZijbeuken, bouwSchip, bouwDwarsschip, bouwKoor, bouwAanbouw,
];
