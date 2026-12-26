import { BOT, RUGZAKPLEK } from '../../vorm/skelet';
import { glij, meng, type V3 } from '../../vorm/veld';
import { plek, reikMetHand, zetVoorwerp } from '../botten';
import { B, BOTMAAT, draaiNaar, maat, rust } from '../gewrichten';
import type { Drager } from '../hand/drager';
import type { Pose } from '../pose';
import { ZITHOOGTE } from '../standen';

/** Vanaf hier zijn de banden van de schouders, als deel van het gaan zitten. */
export const AF = 0.2;
/** Bovenkant van de benen boven de zitting, en de halve dikte van de tas. */
const [SCHOOT, DIK] = [0.15, 0.09];
/** Zo ver van het lijf gaat de tas langs de rechterkant. */
const LANGS = 0.34;
/** Heeft iemand beide handen nodig, dan staat de tas naast de stoel op de vloer. */
const NAAST: V3 = [0.42, 0.205, 0];

const vrij = { links: 1, rechts: 1 };
/** Wat iemand doet, houdt handen bezet; met een telefoon of beker rechts is links nog vrij. */
export function vrijeHanden(lagen: Float32Array, draagt: number, { telefoon, koffie }: { telefoon: number; koffie: number }) {
  vrij.links = 1;
  for (let i = 0; i < lagen.length; i++) if (i !== telefoon && i !== koffie) vrij.links = Math.min(vrij.links, 1 - lagen[i]!);
  vrij.rechts = Math.min(vrij.links, 1 - draagt, 1 - lagen[telefoon]!, 1 - lagen[koffie]!);
  return vrij;
}

const stand = new Float64Array(9);
const doel: [number, number, number] = [0, 0, 0];

/** De rugzak hangt op de rug; wie gaat zitten, haalt hem langs de zij naar voren en legt hem op schoot. */
export function zetRugzak(p: Pose, zit: number, naast: number, { rugzak, schaal }: Drager, { links, rechts }: typeof vrij) {
  if (!rugzak) return;
  const [borst, tas] = [BOT.borst * BOTMAAT, BOT.rugzak * BOTMAAT];
  const op = glij(AF - 0.1, 1, zit);
  const hoog = ZITHOOGTE / schaal + SCHOOT + DIK;
  doel[0] = LANGS * Math.sin(Math.PI * op);
  doel[1] = meng(hoog + 0.1, hoog, op);
  doel[2] = meng(RUGZAKPLEK[2], -0.29, op);
  for (let k = 0; k < 3; k++) doel[k] = meng(doel[k]!, NAAST[k]!, naast);
  zetVoorwerp(BOT.rugzak, doel[0], doel[1], doel[2], -1.45 * op * (1 - naast), 0);
  for (let r = 0; r < 3; r++) {
    let hier = B[borst + r * 4 + 3]!;
    for (let k = 0; k < 3; k++) {
      const as = B[borst + r * 4 + k]!;
      stand[r * 3 + k] = as / maat;
      hier += as * (RUGZAKPLEK[k]! - rust[BOT.borst * 3 + k]!);
    }
    plek[r] = hier;
  }
  const los = glij(0, 0.35, op);
  for (let r = 0; r < 3; r++) B[tas + r * 4 + 3] = meng(plek[r]!, B[tas + r * 4 + 3]!, los);
  draaiNaar(BOT.rugzak, stand, 1 - los);
  if (op <= 0) return;
  // De rechterhand brengt hem naar voren en blijft erop liggen; links komt erbij.
  reikMetHand(p, false, meng(doel[0] * 0.95, 0.09, op), doel[1] + 0.12, meng(doel[2], -0.27, op), glij(0, 0.2, op) * rechts);
  reikMetHand(p, true, -0.09, hoog + 0.12, -0.24, glij(0.75, 1, op) * links);
}
