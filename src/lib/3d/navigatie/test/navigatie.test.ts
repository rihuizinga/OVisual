import { describe, expect, it } from 'vitest';
import type { Plaats } from '../../wereld/typen';
import { beginRoute, maakDrukte, maakNavigatie, routeMetReden, volgRoute } from '../index';
import { langs, vierkant, vloer } from './hulp';

const perron = vloer('perron', 'perron', vierkant(0, 0, 40, 8), 1);
const plek = (x: number, z: number, y = 1): Plaats => ({ x, y, z });

/** Trein langs het perron met één deur, van x 18 tot 20. */
function trein(open: () => boolean) {
  return {
    vloeren: [
      vloer('bak', 'trein', vierkant(5, -3, 35, -0.3), 1.1),
      vloer('deur', 'deur', vierkant(18, -0.6, 20, 0.6), 1.1, { open }),
    ],
  };
}

describe('stap', () => {
  it('schuift langs de rand en gaat er ook met een grote sprong niet overheen', () => {
    const navigatie = maakNavigatie({ vloeren: [perron] });
    const na = navigatie.stap(plek(10, 4), 5, 30);
    expect(na.z).toBeLessThanOrEqual(7.75);
    expect(na.x).toBeGreaterThan(11);
  });

  it('schiet niet door een dun obstakel', () => {
    const navigatie = maakNavigatie({ vloeren: [perron], hindernissen: [{ vlak: vierkant(20, 0, 20.1, 8), van: 1, tot: 2 }] });
    expect(navigatie.stap(plek(10, 4), 25, 0).x).toBeLessThan(20);
  });

  it('stapt niet van een te hoge rand af', () => {
    const navigatie = maakNavigatie({ vloeren: [perron, vloer('straat', 'straat', vierkant(40, 0, 60, 8), 0)] });
    expect(navigatie.stap(plek(35, 4), 10, 0).x).toBeLessThan(40);
  });
});

describe('trein', () => {
  it('is alleen via een open deur bereikbaar', () => {
    let open = false;
    const navigatie = maakNavigatie({ vloeren: [perron] });
    navigatie.voegToe(trein(() => open));
    const [buiten, binnen] = [plek(10, 4), plek(10, -1.6, 1.1)];
    expect(navigatie.route(buiten, binnen)).toBeNull();
    expect(navigatie.stap(plek(19, 2), 0, -4).z).toBeGreaterThan(0);
    open = true;
    const route = navigatie.route(buiten, binnen)!;
    expect(langs(route).some((punt) => navigatie.vloerBij(punt)?.soort === 'deur')).toBe(true);
    expect(navigatie.vloerBij(navigatie.stap(plek(19, 2), 0, -3.5))?.soort).toBe('trein');
    // Door de wand kan nooit, ook niet als de deur open is.
    expect(navigatie.vloerBij(navigatie.stap(plek(10, 2), 0, -4))?.soort).toBe('perron');
  });

  it('een route gaat niet door een andere deur die dicht is', () => {
    const navigatie = maakNavigatie({ vloeren: [perron] });
    navigatie.voegToe(trein(() => true));
    navigatie.voegToe({ vloeren: [vloer('dicht', 'deur', vierkant(9, -0.6, 11, 0.6), 1.1, { open: () => false })] });
    const route = navigatie.route(plek(10, -1.6, 1.1), plek(10, 4))!;
    expect(langs(route).every((punt) => navigatie.vloerBij(punt) !== null)).toBe(true);
    expect(langs(route).some(({ x, z }) => x > 17.5 && Math.abs(z) < 0.5)).toBe(true);
  });

  it('verdwijnt weer helemaal bij vertrek', () => {
    const navigatie = maakNavigatie({ vloeren: [perron] });
    const vertrek = navigatie.voegToe(trein(() => true));
    expect(navigatie.route(plek(10, 4), plek(10, -1.6))).not.toBeNull();
    vertrek();
    expect(navigatie.route(plek(10, 4), plek(10, -1.6))).toBeNull();
    expect(navigatie.vloerBij(plek(10, -1.6))).toBeNull();
    expect(navigatie.route(plek(2, 4), plek(38, 4))).not.toBeNull();
  });
});

describe('route', () => {
  it('is null als een plek of verbinding onbekend is', () => {
    const navigatie = maakNavigatie({ vloeren: [perron, vloer('eiland', 'perron', vierkant(0, 20, 40, 28), 1)] });
    expect(navigatie.route(plek(5, 4), plek(5, 24))).toBeNull();
    expect(navigatie.route(plek(5, 4), plek(5, 100))).toBeNull();
    expect(maakNavigatie().route(plek(0, 0), plek(1, 1))).toBeNull();
  });

  it('blijft op een perron 80 centimeter van de rand', () => {
    const blok = { vlak: vierkant(15, 2, 25, 6), van: 1, tot: 3 };
    const route = maakNavigatie({ vloeren: [perron], hindernissen: [blok] }).route(plek(5, 4), plek(35, 4))!;
    for (const { z } of langs(route)) expect(Math.min(z, 8 - z)).toBeGreaterThanOrEqual(0.79);
  });

  it('neemt met zonderTrappen de lift, en de wandelaar gaat daarin recht omhoog', () => {
    const helling = { hoogte: (x: number) => Math.min(6, Math.max(0, x - 10) * 0.6) };
    const navigatie = maakNavigatie({
      vloeren: [
        vloer('laag', 'gang', vierkant(0, 0, 10.2, 6)), vloer('hoog', 'gang', vierkant(19.8, 0, 30, 6), 6),
        vloer('trap', 'trap', vierkant(10, 0, 20, 2), 0, helling), vloer('brug', 'gang', vierkant(2, 4, 20, 6), 6),
        vloer('lift:1:0', 'lift', vierkant(3, 4, 5, 6), 0.02), vloer('lift:1:1', 'lift', vierkant(3, 4, 5, 6), 6.02),
      ],
    });
    const [van, naar] = [plek(1, 1, 0), plek(28, 3, 6)];
    expect(langs(navigatie.route(van, naar)!).some((punt) => navigatie.vloerBij(punt)?.soort === 'trap')).toBe(true);
    const lift = navigatie.route(van, naar, { zonderTrappen: true })!;
    const loper = beginRoute(van, lift, 1.4);
    let stand = 'onderweg';
    for (let i = 0; i < 60 * 90 && stand === 'onderweg'; i++) stand = volgRoute(navigatie, loper, 1 / 60);
    expect(stand).toBe('klaar');
    expect(loper.plek.y).toBeCloseTo(6);
  });
});

describe('uitleg en rustig zoeken', () => {
  const trap = vloer('trap', 'trap', vierkant(39.8, 0, 50, 3), 1, { hoogte: (x) => 1 + Math.max(0, Math.min(6, (x - 40) * 0.6)) });
  const boven = vloer('boven', 'gang', vierkant(49.8, 0, 60, 8), 7);

  it('zegt waarom er geen route is', () => {
    const navigatie = maakNavigatie({ vloeren: [perron, trap, boven, vloer('los', 'gang', vierkant(80, 0, 90, 8), 1)] });
    const reden = (naar: Plaats, zonderTrappen = false) => routeMetReden(navigatie, plek(5, 4), naar, { zonderTrappen }).reden;
    expect(reden(plek(55, 4, 7))).toBeNull();
    expect(reden(plek(55, 4, 7), true)).toBe('geen lift bekend');
    expect(reden(plek(85, 4))).toBe('geen weg bekend');
    expect(reden(plek(200, 4))).toBe('plek onbekend');
  });

  it('vindt in hapjes dezelfde route, ook als er intussen een trein komt en iemand anders direct zoekt', async () => {
    const navigatie = maakNavigatie({ vloeren: [perron, trap, boven] });
    const antwoord = navigatie.vraagRoute(plek(5, 4), plek(55, 4, 7));
    navigatie.werk(0.2);
    navigatie.voegToe(trein(() => true));
    navigatie.werk(0.2);
    const direct = navigatie.route(plek(5, 4), plek(55, 4, 7));
    for (let i = 0; i < 1000; i++) navigatie.werk(2);
    expect(direct).not.toBeNull();
    expect(await antwoord).toEqual(direct);
  });

  it('van de zijkant kom je niet op een trap', () => {
    const naast = vloer('naast', 'gang', vierkant(40, 3, 50, 8), 1);
    const navigatie = maakNavigatie({ vloeren: [perron, trap, naast] });
    expect(navigatie.vloerBij(navigatie.stap(plek(41, 5), 0, -4))?.soort).not.toBe('trap');
    expect(navigatie.vloerBij(navigatie.stap(plek(38, 1.5), 4, 0))?.soort).toBe('trap');
  });
});

describe('volgRoute', () => {
  it('twee mensen die elkaar tegemoet lopen, wijken uit en komen allebei aan', () => {
    const navigatie = maakNavigatie({ vloeren: [perron] });
    const [a, b] = [plek(3, 4), plek(37, 4)];
    const lopers = [beginRoute(a, navigatie.route(a, b)!), beginRoute(b, navigatie.route(b, a)!)] as const;
    const drukte = maakDrukte();
    let dichtst = Infinity;
    const standen = ['onderweg', 'onderweg'];
    for (let i = 0; i < 60 * 40; i++) {
      drukte.zet(lopers);
      lopers.forEach((loper, j) => (standen[j] = volgRoute(navigatie, loper, 1 / 60, drukte)));
      dichtst = Math.min(dichtst, Math.hypot(lopers[0].plek.x - lopers[1].plek.x, lopers[0].plek.z - lopers[1].plek.z));
    }
    expect(standen).toEqual(['klaar', 'klaar']);
    expect(dichtst).toBeGreaterThan(0.5);
  });
});
