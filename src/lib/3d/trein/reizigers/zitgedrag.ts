import type { Gebaar } from '../../wereld/typen';
import type { Bezigheid, Zitter } from './kiesZitters';

export interface Zithouding {
  gebaar: Gebaar;
  /** Waar iemand naar kijkt; `null` is recht vooruit. */
  kijkt: 'raam' | 'maat' | null;
}

type Wie = Pick<Zitter, 'stoel' | 'bezig' | 'maat' | 'eigen'>;

/** Wat mensen doen die alleen reizen; wat er vaker in staat, komt vaker voor. */
export const BEZIG: readonly Bezigheid[] = ['telefoon', 'telefoon', 'telefoon', 'raam', 'raam', 'rust', 'koffie'];

/** Zo lang duurt een beurt ongeveer: daarna kijkt iemand even op, of praat de ander. */
const BEURT_S = 9;
/** Hoe vaak iemand opkijkt van wat hij doet. */
const KIJKT_OP = 0.25;

/** Vast getal van 0 tot 1 bij een beurt. */
function lot(beurt: number, zaad: number): number {
  const getal = Math.sin(beurt * 127.1 + zaad * 311.7) * 43_758.5453;
  return getal - Math.floor(getal);
}

/** Praten en luisteren om en om; het stel deelt een klok, zodat er nooit twee tegelijk praten. */
function praat({ stoel }: Wie, maat: number, tijd: number): Zithouding {
  const eerste = Math.min(stoel, maat);
  const beurt = Math.floor(tijd / BEURT_S + lot(eerste, 0.5));
  const kans = lot(beurt, eerste);
  // Af en toe valt het stil en kijken ze allebei naar buiten.
  if (kans < 0.3) return { gebaar: 'zitten', kijkt: 'raam' };
  return { gebaar: (kans < 0.65) === (stoel === eerste) ? 'praten' : 'luisteren', kijkt: 'maat' };
}

/** Wat iemand op dit moment doet; verandert om de paar seconden, voor iedereen op een ander moment. */
export function zitgedrag(zitter: Wie, tijd: number): Zithouding {
  const { bezig, maat, eigen } = zitter;
  if (maat !== null) return praat(zitter, maat, tijd);
  const kans = lot(Math.floor(tijd / BEURT_S + eigen), eigen);
  if (bezig === 'raam') return { gebaar: 'zitten', kijkt: kans < KIJKT_OP ? null : 'raam' };
  if (bezig === 'rust') return { gebaar: 'zitten', kijkt: null };
  return kans < KIJKT_OP ? { gebaar: 'zitten', kijkt: 'raam' } : { gebaar: bezig === 'koffie' ? 'koffie' : 'telefoon', kijkt: null };
}
