import { expect, test } from 'vitest';
import { BOT, BOVENARM, ONDERARM, plekOpArm } from '../../vorm/skelet';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';

const uit = new Float32Array(600);
const PALM = plekOpArm(BOVENARM + ONDERARM + 0.078);

/** Hoe ver de twee palmen uit elkaar zijn, en hoe hoog ze zijn, nadat iemand een tel zo staat. */
function meet(klap: number, eigen: number, schaal: number, meer: Partial<Personagehouding> = {}) {
  const beweger = maakBeweger(eigen);
  const drager = { schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
  const houding: Personagehouding = { x: 2, y: 1, z: -3, hoek: 0.8, snelheid: 0, gebaar: 'klappen', klap, ...meer };
  for (let t = 0; t < 2; t += 1 / 30) beweger.beweeg(houding, 1 / 30, drager, uit, 0);
  const [r, l] = [plekVan(BOT.handR, PALM[0] - 0.022, PALM[1], PALM[2]), plekVan(BOT.handL, 0.022 - PALM[0], PALM[1], PALM[2])];
  return { wijd: Math.hypot(r[0]! - l[0]!, r[1]! - l[1]!, r[2]! - l[2]!), hoog: (r[1]! + l[1]!) / 2 - 1 };
}

test.each([0.02, 0.35, 0.7, 0.98])('de palmen raken elkaar en gaan ver genoeg open, bij iedereen (%f)', (eigen) => {
  for (const schaal of [0.66, 0.95, 1.08]) for (const zit of [false, true]) {
    const [dicht, open] = [0, 1].map((klap) => meet(klap, eigen, schaal, { zit }));
    expect(dicht!.wijd).toBeLessThan(0.05);
    expect(open!.wijd / schaal).toBeGreaterThan(0.2);
    // Voor de borst: niet voor het gezicht en niet op schoot.
    expect(dicht!.hoog / schaal).toBeGreaterThan(zit ? 0.75 : 1.05);
    expect(dicht!.hoog / schaal).toBeLessThan(1.3);
  }
});
