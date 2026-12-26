import { expect, test } from 'vitest';
import { BAL_Z, BOT, BOVENARM, ONDERARM, plekOpArm } from '../vorm/skelet';
import { maakBeweger, type Personagehouding } from './beweger';
import { plekVan } from './botten';
import { naastFiets, type Fietsgreep } from './fietsen';

const SEC = 1 / 60;
const uit = new Float32Array(600);
const drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
type Punt = [number, number, number];
const PALM = plekOpArm(BOVENARM + ONDERARM + 0.078);
const palm = (kant: 1 | -1) => plekVan(kant > 0 ? BOT.handR : BOT.handL, (PALM[0] - 0.022) * kant, PALM[1], PALM[2]);
const bal = (kant: 1 | -1) => plekVan(kant > 0 ? BOT.voetR : BOT.voetL, 0.09 * kant, 0, BAL_Z);
const ver = (a: readonly number[], b: { x: number; y: number; z: number }) => Math.hypot(a[0]! - b.x, a[1]! - b.y, a[2]! - b.z);

/** Maten van een stadsfiets, op een plek en met een hoek in de wereld. */
function fiets(x: number, z: number, hoek: number, trapper: number, helling = 0, stil = false): Fietsgreep {
  const [c, s] = [Math.cos(hoek), Math.sin(hoek)];
  const [ch, sh] = [Math.cos(helling), Math.sin(helling)];
  const op = (rechts: number, hoog: number, voor: number) => {
    const [r, y] = [rechts * ch + hoog * sh, hoog * ch - rechts * sh];
    return { x: x + c * r + s * voor, y, z: z + s * r - c * voor };
  };
  const pedaal = (kant: number) => op(kant * 0.13, 0.303 + kant * 0.17 * Math.cos(trapper), -0.08 + kant * 0.17 * Math.sin(trapper));
  const handen = [op(-0.3, 1.1, 0.05), op(0.3, 1.1, 0.05)] as const;
  return { handen, voeten: [stil ? op(-0.3, 0, -0.03) : pedaal(-1), pedaal(1)], zadel: op(0, 0.96, -0.31), hoek, helling, stijging: 0 };
}

const op = (greep: Fietsgreep): Personagehouding => ({ x: 0, y: 0, z: 0, hoek: 0, snelheid: 5, gebaar: 'staan', fiets: { greep } });

test('handen blijven aan het stuur en voeten op de trappers, ook schuin door een bocht', () => {
  for (const schaal of [0.92, 1, 1.08]) {
    const beweger = maakBeweger(0.3);
    let [hand, voet] = [0, 0];
    for (let i = 0; i < 200; i++) {
      const greep = fiets(i * 0.08, -i * 0.03, 0.4 + i * 0.01, i * 0.12, 0.25 * Math.sin(i / 30));
      beweger.beweeg(op(greep), SEC, { ...drager, schaal }, uit, 0);
      hand = Math.max(hand, ver(palm(-1), greep.handen[0]), ver(palm(1), greep.handen[1]));
      voet = Math.max(voet, ver(bal(-1), greep.voeten[0]), ver(bal(1), greep.voeten[1]));
    }
    expect(hand, `hand, maat ${schaal}`).toBeLessThan(0.02);
    expect(voet, `voet, maat ${schaal}`).toBeLessThan(0.05);
  }
});

test('bij stilstaan gaat één voet in een vloeiende beweging naar de grond', () => {
  const beweger = maakBeweger(0.3);
  let vorige: Punt | null = null;
  let snelst = 0;
  for (let i = 0; i < 120; i++) {
    const greep = fiets(0, 0, 0, 0, 0, i > 30);
    beweger.beweeg({ ...op(greep), snelheid: 0 }, SEC, drager, uit, 0);
    const nu = bal(-1);
    if (vorige) snelst = Math.max(snelst, Math.hypot(...nu.map((v, k) => v - vorige![k]!)));
    vorige = nu;
  }
  expect(ver(vorige!, fiets(0, 0, 0, 0, 0, true).voeten[0])).toBeLessThan(0.04);
  expect(snelst).toBeLessThan(0.09);
});

test('opstappen en afstappen gaan zonder sprong', () => {
  const beweger = maakBeweger(0.3);
  const greep = fiets(3, 2, 0.8, 0.5);
  const naast = { ...naastFiets(greep), y: 0, snelheid: 0, gebaar: 'staan' as const };
  let vorige: Punt | null = null;
  let snelst = 0;
  for (let i = 0; i < 300; i++) {
    const houding: Personagehouding = { ...naast, fiets: { greep, aanDeHand: i < 60 || i > 180 } };
    beweger.beweeg(houding, SEC, drager, uit, 0);
    const nu = plekVan(BOT.bekken, 0, 0.94, 0);
    if (vorige) snelst = Math.max(snelst, Math.hypot(...nu.map((v, k) => v - vorige![k]!)));
    if (i === 50) {
      expect(ver(palm(-1), greep.handen[0])).toBeLessThan(0.02);
      expect(ver(palm(1), greep.zadel)).toBeLessThan(0.06);
    }
    if (i === 170) expect(ver(nu, greep.zadel)).toBeLessThan(0.12);
    vorige = nu;
  }
  expect(snelst).toBeLessThan(0.03);
  expect(Math.hypot(vorige![0] - naast.x, vorige![2] - naast.z)).toBeLessThan(0.1);
});
