import { expect, test } from 'vitest';
import { MAAT, vingerplek } from '../../../piano/maten';
import { BOT, BOVENARM, ONDERARM, plekOpArm } from '../../vorm/skelet';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';
import { maakHanden, type Handplekken } from './klavier';

const TOP = plekOpArm(BOVENARM + ONDERARM + 0.168);
const uit = new Float32Array(600);
/** Zit op de kruk en kijkt naar het noorden, zoals in Delft; de piano staat op nul. */
const OP_KRUK: Personagehouding = { x: 0, y: 0, z: MAAT.kruk, hoek: 0, gebaar: 'zitten', snelheid: 0 };
const plek = (toets: number) => {
  const [x, y, z] = vingerplek(toets);
  return { x, y, z };
};

/** Hoe ver de vingertoppen van hun toets zitten nadat iemand een tel zit. */
function mis(links: number, rechts: number, schaal: number): number[] {
  const beweger = maakBeweger(0.3);
  const handen: Handplekken = [plek(links), plek(rechts)];
  const drager = { schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
  for (let t = 0; t < 2; t += 1 / 30) beweger.beweeg({ ...OP_KRUK, handen }, 1 / 30, drager, uit, 0);
  return ([[-1, links], [1, rechts]] as const).map(([kant, toets]) => {
    const [x, y, z] = plekVan(kant > 0 ? BOT.vingertopR : BOT.vingertopL, TOP[0] * kant, TOP[1], TOP[2]);
    const doel = plek(toets);
    return Math.hypot(x - doel.x, y - doel.y, z - doel.z);
  });
}

test.each([[55, 69], [48, 72], [60, 64], [40, 84]])('zittend op de kruk komen de handen bij toets %i en %i', (links, rechts) => {
  for (const schaal of [0.95, 1, 1.08]) for (const ver of mis(links, rechts, schaal)) expect(ver).toBeLessThan(0.02);
});

/** Speelt toetsen na elkaar met rechts, los van elkaar, en meet na elke aanslag de hand. */
function speel(toetsen: readonly number[]) {
  const handen = maakHanden();
  const beelden: { op: number[]; x: number }[] = [];
  const zet = (toets: number, hoogte: number, sec: number) => {
    const hier = plek(toets);
    for (let t = 0; t < sec; t += 1 / 60) handen.volg([plek(48), { ...hier, y: hier.y + hoogte }], OP_KRUK, 1 / 60, 1);
  };
  zet(toetsen[0]!, 0.018, 1);
  for (const toets of toetsen) {
    zet(toets, -0.004, 0.25);
    beelden.push({ op: [...handen.vingers.slice(4)], x: handen.midden(1) });
    zet(toets, 0.018, 0.1);
  }
  return beelden;
}

test('bij een toonladder speelt telkens één vinger, en de hand schuift bijna niet', () => {
  const beelden = speel([60, 62, 64, 65]);
  const spelend = beelden.map(({ op }) => op.map((hoek, i) => (hoek < 0.02 ? i : -1)).filter((i) => i >= 0));
  for (const vingers of spelend) expect(vingers).toHaveLength(1);
  expect(new Set(spelend.map(([vinger]) => vinger)).size).toBeGreaterThanOrEqual(3);
  const breed = Math.max(...beelden.map((b) => b.x)) - Math.min(...beelden.map((b) => b.x));
  expect(breed).toBeLessThan(0.04);
});
