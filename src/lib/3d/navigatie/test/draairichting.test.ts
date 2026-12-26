import { describe, expect, it } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis, Navigatie, Plaats, Vloer } from '../../wereld/typen';
import { beginRoute, maakDrukte, maakNavigatie, volgRoute } from '../index';
import { poortmaat, voorbij } from '../vloeren/poort';
import { maakToeval } from './hulp';

const [STRAAL_M, DUW_MS, SEC] = [1.9, 0.35, 1 / 20];
const MOND = (56 * Math.PI) / 180;

/** Een draaideur in een muur, zo gedraaid als je wilt: buiten is z < 0, de as staat op de oorsprong. */
function maakDraaideur(draai: number) {
  const [cos, sin] = [Math.cos(draai), Math.sin(draai)];
  const om = (x: number, z: number): Punt => [x * cos - z * sin, x * sin + z * cos];
  const bij = (hoek: number, straal: number) => om(-Math.sin(hoek) * straal, -Math.cos(hoek) * straal);
  const boog = (van: number, tot: number, straal: number, delen: number) =>
    Array.from({ length: delen + 1 }, (_, i) => bij(van + ((tot - van) * i) / delen, straal));
  const vloer = (id: string, soort: Vloer['soort'], vlak: Punt[], rest: Partial<Vloer> = {}): Vloer =>
    ({ id, soort, vlak, hoogte: () => 0, ...rest });
  const helft = (naam: string, begin: number, kant: number) =>
    vloer(`draaideur:a:${naam}`, 'deur', boog(begin, begin + Math.PI, STRAAL_M, 12), { stroom: om(0, DUW_MS * kant) });
  const rechthoek = (a: number, b: number, c: number, d: number) => [om(a, b), om(c, b), om(c, d), om(a, d)];
  const gaten = [boog(0, Math.PI * 2, STRAAL_M, 24).slice(0, -1)];
  const vast = (vlak: Punt[]): Hindernis => ({ vlak, van: 0, tot: 2 });
  const glas = [MOND, Math.PI + MOND].flatMap((begin) => Array.from({ length: 8 }, (_, i) => {
    const stuk = (Math.PI - 2 * MOND) / 8;
    const [van, tot] = [begin + i * stuk, begin + (i + 1) * stuk];
    return vast([bij(van, STRAAL_M - 0.05), bij(tot, STRAAL_M - 0.05), bij(tot, STRAAL_M + 0.05), bij(van, STRAAL_M + 0.05)]);
  }));
  const vloeren = [
    vloer('buiten', 'straat', rechthoek(-8, -10, 8, 0), { gaten }), vloer('hal', 'hal', rechthoek(-8, 0, 8, 10), { gaten }),
    helft('in', 0, 1), helft('uit', Math.PI, -1),
  ];
  const muren = [-1, 1].map((k) => vast(rechthoek(k * 8, -0.1, k * STRAAL_M, 0.1)));
  const kern = vast([bij(0, 1.05), bij(Math.PI / 2, 0.35), bij(Math.PI, 1.05), bij(-Math.PI / 2, 0.35)]);
  const plek = (x: number, z: number): Plaats => ({ x: om(x, z)[0], y: 0, z: om(x, z)[1] });
  return { navigatie: maakNavigatie({ vloeren, hindernissen: [...glas, ...muren, kern] }), vloeren, plek };
}

/** Gaat iemand hier in een helft over het midden terug? */
const terug = (navigatie: Navigatie, van: Plaats, naar: Plaats): boolean => {
  const vloer = navigatie.vloerBij(van);
  if (!vloer?.stroom || navigatie.vloerBij(naar) !== vloer) return false;
  return voorbij(poortmaat(vloer), van) > 0 && voorbij(poortmaat(vloer), naar) <= 0;
};

describe.each([0, 0.32, 1.1, 2.5, 4])('een draaideur die %d radialen gedraaid staat', (draai) => {
  const { navigatie, vloeren, plek } = maakDraaideur(draai);

  it('heeft een helft naar binnen en een naar buiten, en elke route houdt zich daaraan', () => {
    const helftVan = (route: Plaats[]) => {
      const door = new Set<string>();
      for (let i = 1; i < route.length; i++) {
        const [a, b] = [route[i - 1]!, route[i]!];
        for (let s = 0; s < 1; s += 0.02) {
          const [hier, straks] = [s, s + 0.02].map((t) => ({ x: a.x + (b.x - a.x) * t, y: 0, z: a.z + (b.z - a.z) * t }));
          expect(terug(navigatie, hier!, straks!)).toBe(false);
          const vloer = navigatie.vloerBij(hier!);
          if (vloer?.stroom && Math.abs(voorbij(poortmaat(vloer), hier!)) < 0.2) door.add(vloer.id);
        }
      }
      return [...door];
    };
    for (const x of [-6, -2, 0, 2, 6]) {
      expect(helftVan(navigatie.route(plek(x, -5), plek(-x, 5))!)).toEqual(['draaideur:a:in']);
      expect(helftVan(navigatie.route(plek(x, 5), plek(-x, -5))!)).toEqual(['draaideur:a:uit']);
    }
  });

  it('brengt twintig mensen van beide kanten naar de overkant, ook als ze elkaar opzij duwen', () => {
    const toeval = maakToeval(7);
    const mensen = Array.from({ length: 20 }, (_, i) => {
      const kant = i % 2 ? 1 : -1;
      const [van, naar] = [plek(toeval() * 12 - 6, kant * (3 + toeval() * 6)), plek(((i * 5) % 13) - 6, -kant * (3.5 + (i % 5)))];
      return { naar, uit: '', loper: beginRoute(van, navigatie.route(van, naar)!, 1.1 + toeval() * 0.5) };
    });
    const drukte = maakDrukte();
    let fout = 0;
    for (let t = 0; t < 120 && mensen.some(({ uit }) => !uit); t += SEC) {
      drukte.zet(mensen.filter(({ uit }) => !uit).map(({ loper }) => loper));
      for (const mens of mensen.filter(({ uit }) => !uit)) {
        const van = mens.loper.plek;
        const stand = volgRoute(navigatie, mens.loper, SEC, drukte);
        if (terug(navigatie, van, mens.loper.plek) || !navigatie.vloerBij(mens.loper.plek)) fout++;
        if (stand !== 'onderweg') mens.uit = stand;
      }
    }
    expect(mensen.map(({ uit }) => uit)).toEqual(mensen.map(() => 'klaar'));
    expect(fout).toBe(0);
  });

  it('brengt wie in de verkeerde helft staat er weer uit', () => {
    for (const { id, stroom } of vloeren.filter((vloer) => vloer.stroom)) {
      const [x, zVoor] = id.endsWith(':in') ? [-1.1, -0.4] : [1.1, 0.4];
      for (const z of [zVoor, -zVoor]) {
        for (const doel of [plek(0, -6), plek(0, 6)]) {
          const van = plek(x, z);
          const route = navigatie.route(van, doel);
          expect(route, `${id} ${z} ${stroom![0]}`).not.toBeNull();
          const loper = beginRoute(van, route!);
          let stand = 'onderweg';
          for (let t = 0; t < 40 && stand === 'onderweg'; t += SEC) stand = volgRoute(navigatie, loper, SEC);
          expect(stand).toBe('klaar');
          expect(Math.hypot(loper.plek.x - doel.x, loper.plek.z - doel.z)).toBeLessThan(0.3);
        }
      }
    }
  });
});
