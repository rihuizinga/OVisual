import type { Bouwsel } from '../vorm/bouwsel';
import { ARMHOEK, BOT, BOVENARM, ONDERARM, plekOpArm, vast } from '../vorm/skelet';
import { DEEL, STOF } from '../vorm/stof';
import type { V3 } from '../vorm/veld';

/** Een opengeslagen boek: halve breedte, halve hoogte, dikte aan de rug, en hoe ver de bladzijden omhoog staan. */
export const BOEK = { half: 0.108, hoog: 0.083, dik: 0.011, open: 0.022 } as const;
/** Waar de hand het boek vasthoudt, gezien vanaf het midden: opzij en omhoog. De rechterhand rechts, de linkerhand gespiegeld. */
export const BOEKGREEP = { opzij: 0.078, omhoog: -0.045, langs: 0.098, huid: 0.018 } as const;
/** De vingers liggen schuin achter het boek: zoveel naar het midden en zoveel omhoog. */
export const BOEKVINGERS = { binnen: 0.6, omhoog: 0.8 } as const;

const [s, c] = [Math.sin(ARMHOEK), Math.cos(ARMHOEK)];
const PALM = plekOpArm(BOVENARM + ONDERARM + BOEKGREEP.langs);

/** Van het boek (naar rechts, omhoog, naar de lezer) naar de rusthouding van de rechterhand. */
function inHand(opzij: number, omhoog: number, naarLezer: number): V3 {
  const [a, b] = [opzij - BOEKGREEP.opzij, omhoog - BOEKGREEP.omhoog];
  const { binnen, omhoog: op } = BOEKVINGERS;
  const vingers = -binnen * a + op * b;
  const duim = op * a + binnen * b;
  const af = naarLezer + BOEKGREEP.huid;
  return [PALM[0] + vingers * s - af * c, PALM[1] - vingers * c - af * s, PALM[2] - duim];
}

/** Bladzijden boven, kaft eronder; samen één dichte vorm. */
export function boek(bouw: Bouwsel) {
  const { half, hoog, dik, open } = BOEK;
  const punt = (u: number, v: number): V3 => {
    const boven = u < 0.5;
    const x = boven ? half * (1 - 4 * u) : half * (4 * u - 3);
    const uit = Math.abs(x) / half;
    const kaft = open * uit;
    const blad = kaft + dik * Math.min(1, uit * 5) * (1 - 0.45 * uit);
    const midden = (kaft + blad) / 2;
    const rand = v === 0 || v === 1;
    return inHand(x, hoog * (v < 0.5 ? 1 : -1), rand ? midden : boven ? blad : kaft);
  };
  const stof = (u: number) => (u < 0.5 ? STOF.beker : STOF.tas);
  bouw.lap({ kolommen: 24, rijen: 3, punt }, { stof, weeg: vast(BOT.handR), deel: DEEL.boek, groei: 0 });
}
