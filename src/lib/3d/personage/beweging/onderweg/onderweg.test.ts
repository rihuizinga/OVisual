import { describe, expect, test } from 'vitest';
import { BOT, RUST } from '../../vorm/skelet';
import { BOTBLAD } from '../../tekening/bladen';
import type { V3 } from '../../vorm/veld';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';
import { paalgreep, paalplek } from './paal';
import { maakRitgevoel } from './ritgevoel';
import { kiesLeven, SLAPERIG, STAKANSEN, zetZitleven, ZITKANSEN } from './treinleven';

const uit = new Float32Array(BOTBLAD.breedte * 4);
const punt = (bot: number, extra: V3 = [0, 0, 0]) =>
  [...plekVan(bot, ...(RUST[bot]!.map((r, k) => r + extra[k]!) as unknown as V3))] as [number, number, number];
const SEC = 1 / 30;
const drager = (schaal = 1) => ({ schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const });
const ZIT: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'zitten', snelheid: 0, zit: true };

function speel(h: Personagehouding, sec: number, bij?: (t: number) => void, { schaal = 1, eigen = 0.4 } = {}) {
  const beweger = maakBeweger(eigen);
  for (let t = 0; t < sec; t += SEC) {
    beweger.beweeg(h, SEC, drager(schaal), uit, 0);
    bij?.(t);
  }
  return beweger;
}

describe('zittend', () => {
  test.each([0.9, 1, 1.08])('wie leest houdt het boek met twee handen boven de schoot (maat %s)', (schaal) => {
    const beweger = speel({ ...ZIT, doet: { wat: 'lezen' } }, 2.5, undefined, { schaal, eigen: 0.95 });
    expect(beweger.leest()).toBe(true);
    const [links, rechts, knie] = [punt(BOT.handL), punt(BOT.handR), punt(BOT.onderbeenR)];
    expect(rechts[0] - links[0]).toBeGreaterThan(0.1 * schaal);
    expect(rechts[0] - links[0]).toBeLessThan(0.36 * schaal);
    for (const hand of [links, rechts]) {
      expect(hand[1]).toBeGreaterThan(knie[1] + 0.06);
      expect(hand[2]).toBeGreaterThan(-0.4);
      expect(hand[2]).toBeLessThan(-0.15);
    }
  });

  test('alleen wie zit, heeft een boek, en dat gaat weer weg', () => {
    expect(speel({ ...ZIT, zit: false, gebaar: 'staan', doet: { wat: 'lezen' } }, 2).leest()).toBe(false);
    const h: Personagehouding = { ...ZIT, doet: { wat: 'lezen' } };
    expect(speel(h, 3, (t) => t > 1.5 && (h.gebaar = 'praten')).leest()).toBe(false);
  });

  test.each([[-1, 0.9], [1, 0.9], [-1, 1.08], [1, 1]] as const)('de arm bij het raam ligt op de leuning (%s, maat %s)', (raam, schaal) => {
    speel({ ...ZIT, doet: { wat: 'raam', raam } }, 6, (t) => {
      if (t < 1) return;
      const [pols, elleboog] = raam < 0 ? [punt(BOT.handL), punt(BOT.onderarmL)] : [punt(BOT.handR), punt(BOT.onderarmR)];
      expect(pols[0] * raam).toBeCloseTo(0.235, 1);
      expect(pols[1]).toBeGreaterThan(0.665);
      expect(pols[1]).toBeLessThan(0.7);
      expect(elleboog[1]).toBeGreaterThan(0.67);
      // Niet door de rugleuning.
      expect(elleboog[2]).toBeLessThan(0.12);
      const [neus, hoofd] = [punt(BOT.hoofd, [0, 0, -0.1]), punt(BOT.hoofd)];
      expect((neus[0] - hoofd[0]) * raam).toBeGreaterThan(0.05);
    }, { schaal });
  });

  test('wie dommelt zakt langzaam weg met de ogen dicht en komt met een schokje overeind', () => {
    const [hoog, ogen]: [number[], number[]] = [[], []];
    speel({ ...ZIT, doet: { wat: 'dommelen', raam: 1 } }, 40, (t) => {
      if (t < 2) return;
      hoog.push(punt(BOT.hoofd, [0, 0, -0.1])[1]);
      ogen.push(uit[BOTBLAD.mimiek * 4]!);
    });
    const stap = hoog.slice(1).map((y, i) => (y - hoog[i]!) / SEC);
    expect(Math.max(...hoog) - Math.min(...hoog)).toBeGreaterThan(0.06);
    expect(Math.min(...stap)).toBeGreaterThan(-0.05);
    expect(Math.max(...stap)).toBeGreaterThan(0.12);
    expect(ogen[hoog.indexOf(Math.min(...hoog))]).toBeLessThan(0.05);
    expect(Math.max(...ogen)).toBeGreaterThan(0.4);
  });
});

describe('bij een paal', () => {
  const paal = { x: 3, y: 0, z: 5 };

  const STANDEN = [[0, false], [2, false], [0, true], [-1.2, true]] as const;
  test.each(STANDEN)('de hand blijft om de paal in een bocht en bij remmen (%s, links: %s)', (hoek, links) => {
    const ritgevoel = maakRitgevoel();
    let [vaart, koers] = [30, 0.4];
    const h: Personagehouding = {
      ...paalplek(paal, hoek, links), snelheid: 0, gebaar: links ? 'telefoon' : 'staan',
      paal: paalgreep(paal), rit: ritgevoel.volg(SEC, vaart, koers),
    };
    let heup: [number, number, number] | null = null;
    let voet: [number, number, number] | null = null;
    let verst = 0;
    speel(h, 14, (t) => {
      if (t > 4 && t < 8) koers += SEC / vaart;
      if (t > 9) vaart -= 1.1 * SEC;
      ritgevoel.volg(SEC, vaart, koers);
      if (t < 3) return;
      const knokkels = punt(links ? BOT.vingersL : BOT.vingersR);
      const af = Math.hypot(knokkels[0] - paal.x, knokkels[2] - paal.z);
      expect(af).toBeGreaterThan(0.025);
      expect(af).toBeLessThan(0.05);
      expect(Math.abs(knokkels[1] - 1.22)).toBeLessThan(0.05);
      const [nu, grond] = [punt(BOT.bekken), punt(BOT.voetR)];
      heup ??= nu;
      voet ??= grond;
      verst = Math.max(verst, Math.hypot(nu[0] - heup[0], nu[2] - heup[2]));
      expect(Math.hypot(grond[0] - voet[0], grond[1] - voet[1], grond[2] - voet[2])).toBeLessThan(0.004);
    });
    expect(verst).toBeGreaterThan(0.03);
    expect(verst).toBeLessThan(0.17);
  });

  test('bij remmen schiet iemand eerst naar voren en leunt dan naar achteren', () => {
    const ritgevoel = maakRitgevoel();
    const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, snelheid: 0, gebaar: 'staan', rit: ritgevoel.volg(SEC, 20, 0) };
    const voor: number[] = [];
    let vaart = 20;
    speel(h, 7, (t) => {
      if (t > 3) vaart -= 1.2 * SEC;
      ritgevoel.volg(SEC, vaart, 0);
      if (t > 2.9) voor.push(-punt(BOT.borst)[2]);
    });
    const begin = voor[0]!;
    expect(Math.max(...voor.slice(0, 30)) - begin).toBeGreaterThan(0.02);
    expect(voor.at(-1)! - begin).toBeLessThan(-0.03);
  });
});

test('een bocht naar rechts duwt de vloer naar rechts', () => {
  const ritgevoel = maakRitgevoel();
  for (let i = 0; i < 60; i++) ritgevoel.volg(SEC, 20, i * 0.002);
  const { x, z } = ritgevoel.volg(SEC, 20, 0.12);
  expect(x).toBeGreaterThan(1);
  expect(Math.abs(z)).toBeLessThan(0.3);
});

test.each([ZITKANSEN, SLAPERIG, STAKANSEN])('kansen tellen op tot 1 en alles komt voor', (kansen) => {
  expect(Object.values(kansen).reduce((som, kans) => som + kans, 0)).toBeCloseTo(1);
  const gekozen = new Set(Array.from({ length: 100 }, (_, i) => kiesLeven(kansen, i / 100)));
  expect(gekozen).toEqual(new Set(Object.keys(kansen)));
});

test('een lezer kijkt af en toe op, een slaper niet', () => {
  const h = { ...ZIT };
  const gezien = (leven: 'lezen' | 'dommelen') =>
    new Set(Array.from({ length: 300 }, (_, t) => (zetZitleven(h, leven, t, 0.3, 1), h.doet?.wat)));
  expect(gezien('lezen')).toEqual(new Set(['lezen', undefined]));
  expect(gezien('dommelen')).toEqual(new Set(['dommelen']));
});
