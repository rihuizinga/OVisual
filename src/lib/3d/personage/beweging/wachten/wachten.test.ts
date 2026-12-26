import { describe, expect, test } from 'vitest';
import { BOT, POLS } from '../../vorm/skelet';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';
import type { Drager } from '../hand/drager';

const mens: Drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' };
const uit = new Float32Array(600);
const SEC = 1 / 60;
const staat: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };
const pols = (links: boolean) => [...plekVan(links ? BOT.handL : BOT.handR, links ? -POLS[0] : POLS[0], POLS[1], POLS[2])];
const ver = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((v, k) => v - b[k]!));

/** Eerst een tel staan, dan wachten, dan weer staan; geeft de polsen per beeld. */
function wacht(eigen: number, wie = mens, seconden = 15) {
  const beweger = maakBeweger(eigen);
  const beelden: { links: number[]; rechts: number[]; wacht: boolean }[] = [];
  for (let t = 0; t < seconden + 3; t += SEC) {
    const wachtNu = t > 1 && t < seconden + 1;
    beweger.beweeg({ ...staat, gebaar: wachtNu ? 'wachten' : 'staan' }, SEC, wie, uit, 0);
    beelden.push({ links: pols(true), rechts: pols(false), wacht: t > 2 && t < seconden + 1 });
  }
  return beelden;
}

/** Zes manieren van wachten, gelijk verdeeld over de mensen. */
const manier = (nr: number) => (nr + 0.5) / 6;

describe('wachten', () => {
  test.each([0, 1, 2, 3, 4, 5])('manier %i: de handen schieten nooit', (nr) => {
    const beelden = wacht(manier(nr));
    for (const kant of ['links', 'rechts'] as const) {
      const schok = beelden.slice(1).map((nu, i) => ver(nu[kant], beelden[i]![kant]));
      expect(Math.max(...schok), kant).toBeLessThan(0.075);
    }
  });

  test('handen op de rug en voor het lijf raken elkaar', () => {
    for (const nr of [2, 3]) {
      for (const { links, rechts } of wacht(manier(nr), mens, 4).filter((b) => b.wacht)) expect(ver(links, rechts)).toBeLessThan(0.16);
    }
  });

  test('niet iedereen wacht op dezelfde manier', () => {
    const eind = [0, 1, 2, 3, 4, 5].map((nr) => wacht(manier(nr), mens, 4).filter((b) => b.wacht).at(-1)!);
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < i; j++) {
        const verschil = Math.max(ver(eind[i]!.links, eind[j]!.links), ver(eind[i]!.rechts, eind[j]!.rechts));
        expect(verschil, `${i} en ${j}`).toBeGreaterThan(0.08);
      }
    }
  });

  test('wie een koffer heeft, houdt die vast', () => {
    const [los, vast] = [wacht(manier(3), { ...mens, koffer: true }, 4).filter((b) => b.wacht).at(-1)!, [-0.3, 0.93, 0.05]];
    expect(ver(los.links, vast)).toBeLessThan(0.08);
  });
});
