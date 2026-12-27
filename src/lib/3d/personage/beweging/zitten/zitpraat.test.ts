import { expect, test } from 'vitest';
import { BOT, RUST } from '../../vorm/skelet';
import type { V3 } from '../../vorm/veld';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';

const uit = new Float32Array(600);
const punt = (bot: number) => [...plekVan(bot, ...(RUST[bot] as V3))] as [number, number, number];
const SEC = 1 / 30;

test.each([[false, 0.1], [false, 0.6], [true, 0.1], [true, 0.6]])(
  'wie zittend praat houdt de armen bij het lijf en de handen boven de schoot (koffer: %s)',
  (koffer, eigen) => {
    const beweger = maakBeweger(eigen);
    const drager = { schaal: 1, hoofd: 1, oud: false, koffer, stok: false, inHand: 'niets' as const };
    const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'praten', snelheid: 0, zit: true };
    for (let t = 0; t < 12; t += SEC) {
      beweger.beweeg(h, SEC, drager, uit, 0);
      if (t < 3) continue;
      const heup = punt(BOT.bekken);
      for (const [elleboog, hand, kant] of [[BOT.onderarmL, BOT.handL, -1], [BOT.onderarmR, BOT.handR, 1]] as const) {
        const [e, k] = [punt(elleboog), punt(hand)];
        expect(e[0] * kant).toBeLessThan(0.29);
        expect(k[0] * kant).toBeLessThan(0.29);
        expect(heup[2] - e[2]).toBeLessThan(0.2);
        expect(k[1]).toBeGreaterThan(heup[1] + 0.04);
        expect(k[1]).toBeLessThan(heup[1] + 0.4);
      }
    }
  },
);
