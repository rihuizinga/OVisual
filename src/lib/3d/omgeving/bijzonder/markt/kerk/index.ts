import type { Metselaar } from '../vorm/metselaar';
import type { Stap } from '../vorm/stap';
import { bouwAanbouw, bouwKoor, bouwKooreind, bouwKoorzijde } from './koor';
import { bouwHugo, bouwSokkel, HUGO } from './hugo';
import { bouwInfobord } from './infobord';
import { ZIJBEUKEN } from './maten';
import { bouwDwarsschip, bouwSchip, bouwZijbeuk } from './schip';
import { bouwDonkereAchtkant, bouwLichteAchtkant, bouwSpits, bouwTorenzijde, bouwVierkant } from './toren';

export { KIJKT_NAAR, PLEK } from './maten';
/** Het beeld van Hugo en het orgel staan ver voor de kerk; daar loop je langs. */
export const KLEIN = { x: HUGO.x, z: HUGO.z, m: 24 };

/** De Nieuwe Kerk in stukjes, zodat er tussendoor beelden getekend kunnen worden. */
export const STAPPEN: readonly Stap[] = [
  // Tegen de achterkant van de toren staat het schip; daar zijn kleine details niet nodig.
  ...[0, 90, 180, 270].map((graden) => (m: Metselaar, fijn: boolean) => bouwTorenzijde(m, graden, fijn && graden !== 180)),
  bouwVierkant, bouwLichteAchtkant, bouwDonkereAchtkant, bouwSpits,
  ...ZIJBEUKEN.map((beuk) => (m: Metselaar, fijn: boolean) => bouwZijbeuk(m, beuk, fijn)),
  bouwSchip, bouwDwarsschip, bouwKoor,
  ...[-1, 1].map((kant) => (m: Metselaar, fijn: boolean) => bouwKoorzijde(m, kant, fijn)),
  bouwKooreind, bouwAanbouw, bouwSokkel, bouwHugo, bouwInfobord,
];
