import { expect, test } from 'vitest';
import type { Plaats } from '../../../wereld/typen';
import { BOT, KNOKKELS, plekOpArm, BOVENARM, ONDERARM } from '../../vorm/skelet';
import { maakBeweger } from '../beweger';
import { plekVan } from '../botten';
import type { Personagehouding } from '../hand/drager';
import { maakBaliewerk } from '../zitten/balie';
import { maakWegwijzer, type Vraag } from './wegwijzer';

const [SEC, BLAD] = [1 / 60, 0.74];
/** De top van de wijsvinger, die bij het wijzen het handbot volgt. */
const TOP = plekOpArm(BOVENARM + ONDERARM + 0.168);
const WIJSVINGER_Z = KNOKKELS[2] - 0.027;
const uit = new Float32Array(600);
const BEZOEK: Plaats = { x: 0.3, y: 0, z: 2.6 };
const SCHERM: Plaats = { x: 0.42, y: 1.04, z: 0.62 };

/** Laat iemand bewegen en meet elk beeld beide handen: de knokkel en de top van de wijsvinger. */
function speel(volg: (sec: number, vraag?: Vraag) => Personagehouding, schaal: number, eigen: number) {
  const beweger = maakBeweger(eigen);
  const drager = { schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
  return (sec: number, vraag?: Vraag) =>
    Array.from({ length: Math.round(sec / SEC) }, () => {
      beweger.beweeg(volg(SEC, vraag), SEC, drager, uit, 0);
      return [-1, 1].map((kant) => {
        const bot = kant < 0 ? BOT.handL : BOT.handR;
        return {
          knok: [...plekVan(bot, KNOKKELS[0] * kant, KNOKKELS[1], WIJSVINGER_Z)],
          top: [...plekVan(bot, TOP[0] * kant, TOP[1], WIJSVINGER_Z)],
        };
      });
    });
}
type Beeld = ReturnType<ReturnType<typeof speel>>[number];

/** Hoe ver naast het doel de vinger wijst, in graden, voor de hand die het best wijst. */
function ernaast(beeld: Beeld, doel: Plaats) {
  return Math.min(
    ...beeld.map(({ knok, top }) => {
      const vinger = top.map((t, k) => t - knok[k]!);
      const lijn = [doel.x - knok[0]!, doel.y - knok[1]!, doel.z - knok[2]!];
      const inproduct = vinger.reduce((som, v, k) => som + v * lijn[k]!, 0);
      return (Math.acos(inproduct / Math.hypot(...vinger) / Math.hypot(...lijn)) * 180) / Math.PI;
    }),
  );
}

/** De verste stap van een vingertop tussen twee beelden, in meters. */
const versteStap = (beelden: Beeld[]) =>
  Math.max(...beelden.slice(1).flatMap((b, i) => b.map(({ top }, h) => Math.hypot(...top.map((t, k) => t - beelden[i]![h]!.top[k]!)))));

const VER: Plaats[] = [{ x: -9, y: 1.6, z: 6 }, { x: 12, y: 3, z: 2 }, { x: 0.5, y: 0, z: 20 }];

test.each(VER.flatMap((doel) => [0.92, 1.08].map((schaal) => [doel, schaal] as const)))(
  'staand wijst iemand vloeiend naar %o, bij schaal %f',
  (doel, schaal) => {
    const beeld = speel(maakWegwijzer({ x: 0, y: 0, z: 0, hoek: Math.PI }).volg, schaal, 0.7);
    const vraag = { bezoek: BEZOEK, praat: true };
    beeld(2, vraag);
    const reeks = beeld(2, { ...vraag, wijst: doel });
    expect(ernaast(reeks.at(-1)!, doel)).toBeLessThan(6);
    expect(versteStap([...reeks, ...beeld(2, vraag)])).toBeLessThan(0.07);
  },
);

test.each([0.92, 1, 1.08])('zittend wijst iemand naar het scherm, zonder het te raken en boven het blad, bij schaal %f', (schaal) => {
  const beeld = speel(maakBaliewerk({ x: 0, y: 0, z: 0, hoek: Math.PI, blad: BLAD }, 3).volg, schaal, 0.4);
  beeld(2);
  const vraag = { bezoek: BEZOEK, praat: true };
  const reeks = [...beeld(1, vraag), ...beeld(2, { ...vraag, wijst: SCHERM })];
  const einde = reeks.at(-1)!;
  const ver = Math.min(...einde.map(({ top }) => Math.hypot(top[0]! - SCHERM.x, top[1]! - SCHERM.y, top[2]! - SCHERM.z)));
  // Doorgetrokken komt de vinger binnen een paar centimeter van de plek uit.
  expect(Math.sin((ernaast(einde, SCHERM) * Math.PI) / 180) * (ver + 0.08)).toBeLessThan(0.03);
  expect(ver).toBeGreaterThan(0.02);
  const alles = [...reeks, ...beeld(2)];
  expect(versteStap(alles)).toBeLessThan(0.07);
  for (const { top, knok } of alles.flat()) expect(Math.min(top[1]!, knok[1]!)).toBeGreaterThan(BLAD);
});

test.each([0.05, 0.3, 0.6, 0.95])('zonder bezoek staan de armen over elkaar, wie het ook is (%f)', (eigen) => {
  const beeld = speel(maakWegwijzer({ x: 0, y: 0, z: 0, hoek: Math.PI }).volg, 1, eigen);
  const [links, rechts] = beeld(3).at(-1)!;
  // De handen liggen allebei voorbij het midden, op borsthoogte en voor het lijf.
  expect(links!.knok[0]).toBeLessThan(0);
  expect(rechts!.knok[0]).toBeGreaterThan(0);
  for (const { knok } of [links!, rechts!]) {
    expect(knok[1]).toBeGreaterThan(1);
    expect(knok[1]).toBeLessThan(1.35);
    expect(knok[2]).toBeGreaterThan(0.1);
  }
});
