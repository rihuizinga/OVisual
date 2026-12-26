import { BOT, BOVENARM, ONDERARM, plekOpArm } from '../../vorm/skelet';
import type { V3 } from '../../vorm/veld';
import { naarWereld, plek, reikNaarPlek } from '../botten';
import { B, BOTMAAT, rust } from '../gewrichten';
import type { Pose } from '../pose';

const POLS = BOVENARM + ONDERARM;
/** Waar een hand iets raakt: met de vingertoppen, of met de palm om een steel. */
const TOP = plekOpArm(POLS + 0.168);
const PALM: V3 = [plekOpArm(POLS + 0.078)[0] - 0.022, plekOpArm(POLS + 0.078)[1], plekOpArm(POLS + 0.078)[2]];
const ELLEBOOG_OMLAAG: V3 = [0.7, -0.75, 0.45];

const raakt = new Float64Array(3);
/** Waar het raakpunt van een hand nu in de wereld is. */
function meetRaakpunt(bot: number, spiegel: 1 | -1, [x, y, z]: V3) {
  const dx = x * spiegel - rust[bot * 3]!;
  const dy = y - rust[bot * 3 + 1]!;
  const dz = z - rust[bot * 3 + 2]!;
  for (let r = 0; r < 3; r++) {
    const b = bot * BOTMAAT + r * 4;
    raakt[r] = B[b + 3]! + B[b]! * dx + B[b + 1]! * dy + B[b + 2]! * dz;
  }
}

const doel = new Float64Array(3);
const pols = new Float64Array(3);
/**
 * Brengt vingertoppen of handpalm naar (x, y, z) in het lijf. Hoe de hand staat hangt af van de arm, dus we zetten de pols,
 * kijken hoeveel het scheelt en schuiven bij. `pool` is de kant waar de elleboog heen wijst.
 */
export function grijp(p: Pose, links: boolean, x: number, y: number, z: number, w: number, metTop: boolean, pool = ELLEBOOG_OMLAAG) {
  if (w <= 0.001) return;
  const hand = links ? BOT.handL : BOT.handR;
  const spiegel = links ? -1 : 1;
  const bot = metTop ? (links ? BOT.vingertopL : BOT.vingertopR) : hand;
  const punt = metTop ? TOP : PALM;
  naarWereld(x, y, z);
  meetRaakpunt(bot, spiegel, punt);
  for (let r = 0; r < 3; r++) {
    doel[r] = raakt[r]! + (plek[r]! - raakt[r]!) * w;
    pols[r] = B[hand * BOTMAAT + r * 4 + 3]!;
  }
  for (let keer = 0; keer < 12; keer++) {
    for (let r = 0; r < 3; r++) {
      pols[r]! += doel[r]! - raakt[r]!;
      plek[r] = pols[r]!;
    }
    reikNaarPlek(p, links, 1, pool);
    meetRaakpunt(bot, spiegel, punt);
    if (Math.abs(doel[0]! - raakt[0]!) + Math.abs(doel[1]! - raakt[1]!) + Math.abs(doel[2]! - raakt[2]!) < 0.002) return;
  }
}
