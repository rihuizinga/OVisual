import { expect, test } from 'vitest';
import { leesVloer, pakVloer } from '../../../../navigatie/draad/vloerpost';
import { beginRoute } from '../../../../navigatie/lopers/loper';
import { volgRoute } from '../../../../navigatie/lopers/volgRoute';
import { maakNavigatie } from '../../../../navigatie/maakNavigatie';
import type { Plaats, Vloer } from '../../../../wereld/typen';
import { voegBibliotheekToe } from '../hindernissen';
import { dakhoogte, HOEK } from '../maten';
import { HAL_Y, plek, rond } from './plan';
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
