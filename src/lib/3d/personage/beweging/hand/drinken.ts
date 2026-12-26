import { BOT, BOVENARM, ONDERARM, plekOpArm, POLS } from '../../vorm/skelet';
import { plek, reikNaarPlek, zetVingerbotten } from '../botten';
import { B, BOTMAAT, draaiNaar, maat, rust } from '../gewrichten';
import { POSE, type Pose } from '../pose';
import { LIPPEN } from './fluit';
import { HUID } from './vingers';

/** Waar je uit drinkt: hoe het in de hand ligt, en waar de rand zit die aan de lippen komt. */
export interface Slok {
  /** Van de huid van de palm tot het midden, en vanaf de pols langs de vingers. */
  af: number;
  langs: number;
  /** Van de greep omhoog tot de opening, en van het midden van de opening tot de rand. */
  top: number;
  rand: number;
  /** Hoe ver je het kantelt, in radialen vanaf rechtop. */
  kantel: number;
  /** Is het in echte meters gemaakt, dan groeit het niet mee met hoe groot iemand is. */
  echt: boolean;
}

/** De beker uit `kleding/spullen.ts`. */
export const BEKER: Slok = { af: 0.022, langs: 0.093, top: 0.074, rand: 0.03, kantel: 1.0, echt: false };

/** Zo ver verdwijnt eten bij een hap tussen de lippen. */
const HAP = 0.008;

/**
 * Hoe iets van deze maat naar de mond gaat. Uit iets hoogs en ronds drink je: een fles gaat verder achterover dan een
 * beker, en heeft een smalle hals. Al het andere is eten, en dat gaat met het eind (`op` is hoe lang het in de hand
 * omhoog steekt) naar de lippen.
 */
export function slokUit({ x, y, z }: { x: number; y: number; z: number }, op: number, { af, langs }: Pick<Slok, 'af' | 'langs'>): Slok {
  const drinken = y > Math.max(x, z) * 1.15 && Math.min(x, z) > Math.max(x, z) * 0.7;
  if (!drinken) return { af, langs, top: op / 2 - HAP, rand: 0, kantel: 1.25, echt: true };
  const fles = y > x * 2.45;
  return { af, langs, top: y / 2, rand: x * (fles ? 0.12 : 0.42), kantel: fles ? 1.6 : 1.05, echt: true };
}

/** Zo ver draait de hand om de fles heen, zodat de onderarm van opzij komt en niet voor het gezicht langs. */
const OM = 0.75;
const [so, co] = [Math.sin(OM), Math.cos(OM)];
const hand = new Float64Array(9);

/** Brengt de rechterhand een deel `w` naar de mond, met de rand precies aan de lippen. */
export function zetSlok(p: Pose, w: number, { af, langs, top, rand, kantel, echt }: Slok) {
  if (w <= 0) return;
  const h = BOT.hoofd * BOTMAAT;
  const hoofdmaat = Math.hypot(B[h]!, B[h + 4]!, B[h + 8]!);
  const krimp = echt ? 1 / maat : 1;
  const [s, c] = [Math.sin(kantel), Math.cos(kantel)];
  const [px, py, pz] = plekOpArm(BOVENARM + ONDERARM + langs);
  const [hx, hy, hz] = [px - HUID - af * krimp - POLS[0], py - POLS[1], pz - POLS[2]];
  for (let r = 0; r < 3; r++) {
    const [x, y, z] = [B[h + r * 4]! / hoofdmaat, B[h + r * 4 + 1]! / hoofdmaat, B[h + r * 4 + 2]! / hoofdmaat];
    // Naar de opening toe, en daar dwars op: van het gezicht af.
    const op = y * c + z * s;
    const voor = y * s - z * c;
    hand[r * 3] = so * voor + co * x;
    hand[r * 3 + 1] = so * x - co * voor;
    hand[r * 3 + 2] = -op;
    let lip = B[h + r * 4 + 3]!;
    for (let k = 0; k < 3; k++) lip += B[h + r * 4 + k]! * (LIPPEN[k]! - rust[BOT.hoofd * 3 + k]!);
    const inHand = hand[r * 3]! * hx + hand[r * 3 + 1]! * hy + hand[r * 3 + 2]! * hz;
    plek[r] = lip + (voor * rand - op * top) * krimp * maat - inHand * maat;
  }
  reikNaarPlek(p, false, w, [0.9, -0.75, 0.05]);
  draaiNaar(BOT.handR, hand, w);
  zetVingerbotten(p, POSE.armR, BOT.schouderR, 1);
}
