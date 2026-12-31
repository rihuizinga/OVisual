import { expect, test } from 'vitest';
import { leesVloer, pakVloer } from '../../../../navigatie/draad/vloerpost';
import { beginRoute } from '../../../../navigatie/lopers/loper';
import { volgRoute } from '../../../../navigatie/lopers/volgRoute';
import { maakNavigatie } from '../../../../navigatie/maakNavigatie';
import type { Plaats, Vloer } from '../../../../wereld/typen';
import { zoekPlekRond } from '../../../../wereld/plaats/landing';
import { ligtIn } from '../../../../spoor/wereld';
import { voegBibliotheekToe } from '../hindernissen';
import { dakhoogte, GRASDAK, HOEK, TRAP } from '../maten';
import { DOORGANG } from './glasplan';
import { HAL, HAL_Y, plek, rond, traplijn, VLUCHTEN } from './plan';
import { STOELEN } from './meubels';
import { verdeelPlekken } from './plaatsen';

const plein: Vloer = {
  id: 'plein', soort: 'straat', vlak: [[1230, 440], [1258, 440], [1243, 510], [1230, 510]], hoogte: () => 0,
};
const buiten = { x: 1236, y: 0, z: 470 };
const [x, z] = rond(300, 4);
const boven = { x, y: 18, z };
const gras = plek(-24, 34.4);
const dak = { x: gras[0], y: dakhoogte(gras), z: gras[1] };

test('vanaf het plein naar de vierde ring en het grasdak en terug, ook via de routewerker', { timeout: 30000 }, () => {
  const hier = maakNavigatie({ vloeren: [plein] });
  const draad = maakNavigatie({ vloeren: [plein] });
  const bieb = voegBibliotheekToe(HOEK, {
    voegToe(deel) {
      const weg = hier.voegToe(deel);
      draad.voegToe({ ...deel, vloeren: deel.vloeren.map((v) => leesVloer(pakVloer(v), () => true)) });
      return weg;
    },
  })!;
  for (const zoeker of [hier, draad]) {
    const loop = (van: Plaats, naar: Plaats) => {
      const route = zoeker.route(van, naar);
      expect(route).not.toBeNull();
      const loper = beginRoute(van, route!);
      for (let i = 0; i < 4000; i++) {
        const stand = volgRoute(hier, loper, 0.05);
        if (stand === 'onderweg') continue;
        expect(stand).toBe('klaar');
        expect(Math.hypot(loper.plek.x - naar.x, loper.plek.y - naar.y, loper.plek.z - naar.z)).toBeLessThan(0.25);
        return;
      }
      throw new Error('De wandelaar bereikt het doel niet');
    };
    for (const doel of [boven, dak]) {
      loop(buiten, doel);
      loop(doel, buiten);
    }
  }
  expect(bieb.binnen(boven)).toBe(true);
  expect(bieb.binnen(dak)).toBe(false);
  bieb.weghalen();
  expect(hier.vloerBij(boven)).toBeNull();
});

test('je kunt opstaan naast de lezers en op ieder picknickkleed', () => {
  const nav = maakNavigatie();
  const bieb = voegBibliotheekToe(HOEK, nav)!;
  const { vrij, lezers, buiten: picknick } = verdeelPlekken([0, 0]);
  expect(vrij.filter((p) => p.zitvlak)).toHaveLength(4);
  const bezet = new Set([...lezers, ...picknick].map((p) => p.id));
  for (const stoel of vrij) {
    expect(bezet.has(stoel.id)).toBe(false);
    expect(nav.vloerBij(stoel.uit!)?.id.startsWith('bieb:')).toBe(true);
    expect(nav.botst(stoel.uit!, 0.3)).toBe(false);
  }
  const [a, b] = plek(0, 0);
  expect(bieb.binnen({ x: a, y: HAL_Y, z: b })).toBe(true);
  expect(bieb.dicht(a, HAL_Y + 1, b)).toBe(false);
  expect(bieb.dicht(a, HAL_Y - 0.2, b)).toBe(true);
  expect(voegBibliotheekToe({ lat: 52.37, lng: 4.9 }, nav)).toBeNull();
});

test('vanuit de lucht land je niet op de verborgen straat onder de trap of het bordes', () => {
  const straat: Vloer = { ...plein, vlak: [[1200, 390], [1360, 390], [1360, 530], [1200, 530]] };
  const nav = maakNavigatie({ vloeren: [straat] });
  const bieb = voegBibliotheekToe(HOEK, nav)!;
  const [a, b] = traplijn(0);
  const [c, d] = traplijn(1);
  for (const t of [0.39, 0.44, 0.48, 0.65, 0.85, 0.96]) {
    const [l, r] = traplijn(t);
    for (const deel of [0.2, 0.5, 0.8]) {
      const ik = { x: l[0] + (r[0] - l[0]) * deel, z: l[1] + (r[1] - l[1]) * deel, y: 0 };
      expect(nav.botst(ik, 0.25)).toBe(true);
      expect(nav.botst({ ...ik, y: HAL_Y * Math.min(t / TRAP.deel, 1) }, 0.25)).toBe(false);
      const veilig = zoekPlekRond(nav)({ ...ik, y: 40 });
      expect(veilig).not.toBeNull();
      expect(ligtIn([veilig!.x, veilig!.z], [a, b, d, c])).toBe(false);
      expect(ligtIn([veilig!.x, veilig!.z], GRASDAK)).toBe(false);
    }
  }
  bieb.weghalen();
});

test('je loopt vanaf de straat zonder sprong de grashelling op en weer af', () => {
  const straat: Vloer = { ...plein, vlak: [[1200, 390], [1360, 390], [1360, 530], [1200, 530]], hoogte: () => 0.14 };
  const nav = maakNavigatie({ vloeren: [straat] });
  const bieb = voegBibliotheekToe(HOEK, nav)!;
  for (const z of [490, 493, 496]) {
    let ik = { x: 1235, y: 0.14, z };
    for (let i = 0; i < 320; i++) ik = nav.stap(ik, 0.1, 0);
    expect(nav.vloerBij(ik)?.id).toBe('bieb:dak');
    expect(ik.y > 4).toBe(true);
    for (let i = 0; i < 320; i++) ik = nav.stap(ik, -0.1, 0);
    expect(nav.vloerBij(ik)?.id).toBe('plein');
    expect(ik.x < 1236).toBe(true);
  }
  bieb.weghalen();
});

test('de enige toegang tot Coffee Star loopt parallel aan de bibliotheekdeuren', () => {
  const nav = maakNavigatie();
  const bieb = voegBibliotheekToe(HOEK, nav)!;
  const bots = (u: number, v: number) => {
    const [x, z] = plek(u, v);
    return nav.botst({ x, y: HAL_Y, z }, 0.3);
  };
  const [[u, v], [a, b]] = DOORGANG;
  const [, , , , , , , zuid, noord] = HAL;
  const kruis = (a - u) * (zuid[1] - noord[1]) - (b - v) * (zuid[0] - noord[0]);
  expect(Math.abs(kruis)).toBeLessThan(0.001);
  for (const x of [-14, -15, -16, -17, -17.5]) expect(bots(x, (v + b) / 2)).toBe(false);
  for (let i = 0; i <= 25; i++) expect(bots(-17.9, 1.7 + i / 10)).toBe(false);
  expect(bots(-17, -1.16)).toBe(true);
  expect(bots(-15, -0.75)).toBe(true);
  expect(bots(-17, 5)).toBe(true);
  expect(bots(-21, 11.45)).toBe(true);
  bieb.weghalen();
});

test('de volgcamera stopt voor kolommen, traptreden en het plafond boven het portaal', () => {
  const bieb = voegBibliotheekToe(HOEK, maakNavigatie())!;
  const [x, z] = plek(-22, -4);
  const omhoog = { x: 0, y: 1, z: 0 };
  expect(bieb.vrij({ x, y: HAL_Y + 1.5, z }, omhoog, 5)).toBeLessThan(3);
  const [a, b] = plek(-15.4, 7.2);
  expect(bieb.vrij({ x: a, y: HAL_Y + 1.5, z: b }, { x: 1, y: 0, z: 0 }, 3)).toBeLessThan(1);
  const [c, d] = rond(-5.5, 8.7);
  expect(bieb.vrij({ x: c, y: HAL_Y + 1, z: d }, omhoog, 5)).toBeLessThan(1.6);
  bieb.weghalen();
});

test('na de drempel blijft de camera aan de binnenkant van de sluitende pui', () => {
  const bieb = voegBibliotheekToe(HOEK, maakNavigatie())!;
  const [[a, b], [c, d]] = TRAP.deur;
  const x = (a + c) / 2;
  const z = (b + d) / 2;
  const terug = { x: -1, y: 0, z: 0 };
  for (const stap of [0.2, 1, 3, 5.2]) {
    expect(bieb.vrij({ x: x + stap, y: HAL_Y + 1.5, z }, terug, 7)).toBeLessThan(stap);
  }
  expect(bieb.vrij({ x: x - 1, y: HAL_Y + 1.5, z }, terug, 2)).toBe(2);
  bieb.weghalen();
});

test('beide leuningen houden je tegen op elke trap en de bovenste leeszaal heeft zitplekken', () => {
  const nav = maakNavigatie();
  const bieb = voegBibliotheekToe(HOEK, nav)!;
  for (const { hoek: [a, b], hoog: [laag, hoog], straal: [r0, r1] } of VLUCHTEN) {
    for (const t of [0.12, 0.5, 0.88]) {
      const botst = (r: number) => {
        const [x, z] = rond(a + (b - a) * t, r);
        return nav.botst({ x, z, y: laag + (hoog - laag) * t }, 0.3);
      };
      expect(botst(r0 + 0.18)).toBe(true);
      expect(botst(r1 - 0.18)).toBe(true);
      expect(botst((r0 + r1) / 2)).toBe(false);
    }
  }
  expect(STOELEN.filter((stoel) => stoel.y === 18)).toHaveLength(12);
  bieb.weghalen();
});

test('de studieblokken hebben zitplekken aan beide kanten en vrije uitgangen', () => {
  const nav = maakNavigatie();
  const bieb = voegBibliotheekToe(HOEK, nav)!;
  const banken = STOELEN.filter(({ id }) => id.startsWith('bieb-bank-'));
  expect(banken).toHaveLength(32);
  expect(STOELEN.filter(({ id }) => id.startsWith('bieb-werk-'))).toHaveLength(16);
  expect(STOELEN.filter(({ id }) => id.startsWith('bieb-studie-'))).toHaveLength(36);
  for (const stoel of banken) {
    const [x, z] = stoel.achter;
    expect(nav.botst({ x, z, y: HAL_Y }, 0.3)).toBe(false);
    expect(nav.botst(stoel, 0.3)).toBe(true);
  }
  for (const v of [15.5, 16.1, 17.3, 18.5, 19.7]) {
    const [x, z] = plek(0, v);
    expect(nav.botst({ x, z, y: HAL_Y }, 0.4)).toBe(false);
  }
  bieb.weghalen();
});
