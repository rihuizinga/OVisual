import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { maakNavigatie } from '../../../navigatie';
import type { Plaats } from '../../../wereld/typen';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { bouwStationswereld } from '../../bouwStationswereld';
import { meetKaart } from '../meetKaart';
import { laadKaart } from '../proef/laad';
import { KOPGEBOUWEN } from './gebouw';
import { kiesBankplekken, kiesKijkkant, vrijeKanten, zoekTrapvoeten } from './kopinrichting';
import { donkerder } from './wanden';

const GVC = KOPGEBOUWEN.GVC!;

test('een zaak onder het kantoor kijkt naar de dichtstbijzijnde loop, een zaak in de hoge hal naar de poortjes', () => {
  const deuren = [[-10, -6], [30, 34]] as const;
  expect(kiesKijkkant([-20, -170], GVC.u[0], deuren)).toBe(90);
  expect(kiesKijkkant([0, -170], GVC.u[0], deuren)).toBe(270);
  expect(kiesKijkkant([0, -145], GVC.u[0], deuren)).toBe(180);
});

test('de naam komt alleen aan een kant waar geen andere zaak tegenaan staat', () => {
  const pand = { laag: 'boven', v: 0, u: 0, y: 0, graden: 0, breed: 8, diep: 6, hoog: 3, vloer: '' } as const;
  // Bij 0 graden ligt de voorkant naar -u: het pand loopt van u 0 tot 6.
  const kanten = (vakken: Parameters<typeof vrijeKanten>[2]) => vrijeKanten({} as Bouwplaats, pand, vakken);
  expect(kanten([])).toEqual({ rug: true, zij: [1, -1] });
  expect(kanten([[-4, 6.2, 4, 12]]).rug).toBe(false);
  expect(kanten([[4.2, 0, 12, 6]]).zij).toHaveLength(1);
});

test('de staanders van de glaswand zijn donkerder dan hun staal', () => {
  expect(donkerder('#ffffff', 0.5)).toBe('#808080');
  expect(donkerder('#000000')).toBe('#000000');
});

test('banken staan achter de poortjes, uit elkaar en nooit in iets anders', () => {
  const vol = [0, GVC.poortlijn, 20, GVC.poortlijn + 30] as const;
  const plekken = kiesBankplekken(GVC, [vol]);
  expect(plekken.length).toBeGreaterThan(2);
  plekken.forEach(([v, u], i) => {
    expect(u).toBeGreaterThan(GVC.poortlijn + 6);
    expect(v < 0 || v > 20).toBe(true);
    if (i > 0) expect(v - plekken[i - 1]![0]).toBeGreaterThanOrEqual(16);
  });
});

describe('de hal van Den Haag Centraal', () => {
  let station: NonNullable<ReturnType<typeof bouwStationswereld>>;
  let navigatie: ReturnType<typeof maakNavigatie>;
  const { plattegrond, voorzieningen } = laadKaart('GVC');
  const { stelsel } = meetKaart(plattegrond, undefined, GVC)!;
  const zoek = (soort: string) => station.plekken.filter((plek) => plek.soort === soort) as (Plaats & { id: string; vloer: string })[];
  const [x, z] = stelsel.naarWereld(12, -178);
  const plein: Plaats = { x, y: 0, z };
  beforeAll(() => {
    vi.useFakeTimers({ now: new Date('2026-12-16T09:00:00Z'), toFake: ['Date'] });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    station = bouwStationswereld(plattegrond, 'GVC', { algemeen: true, voorzieningen, poortjesDicht: true })!;
    navigatie = maakNavigatie(station);
  });
  afterAll(() => {
    station.opruimen();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test('door de hal kom je alleen langs de poortjes bij elk perron, en ook weer terug', () => {
    const ingangen = zoek('ingang');
    expect(ingangen.length).toBeGreaterThan(1);
    for (const { id } of station.perrons) {
      const perron = zoek('wachtplek').find(({ vloer }) => vloer === id)!;
      for (const buiten of [plein, ...ingangen]) {
        for (const [van, naar] of [[buiten, perron], [perron, buiten]] as const) {
          // Zonder kaart blijft alleen de openbare brug over de perrons over, ver achter de hal.
          const om = navigatie.route(van, naar) ?? [];
          if (om.length > 0) expect(Math.max(...om.map((punt) => stelsel.naarLokaal([punt.x, punt.z])[1])), id).toBeGreaterThan(90);
          expect(navigatie.route(van, naar, { metKaart: true, zonderTrappen: true }), id).not.toBeNull();
        }
      }
    }
  }, 120_000);

  test('de poortjes staan in de hal, bij de zijdeuren en onderaan de trap van de tramhalte', () => {
    const rijen = new Set(zoek('poortje').map(({ id }) => id.split('-')[1]));
    expect(rijen.size).toBe(6);
    expect(zoekTrapvoeten(meetKaart(plattegrond, undefined, GVC)!, GVC)).toHaveLength(1);
  });

  test('elke winkel en kaartautomaat bereik je zonder in te checken', () => {
    expect(station.winkels.map(({ naam }) => naam).toSorted()).toEqual([
      'AH to go', 'BLOEM!', 'Bar Beton', 'Burger King', 'Coco & Sebas', 'Etos', 'HEMA', 'Jambelles', 'Julia\'s', 'Kiosk', 'Kiosk', 'Relay',
      'Sissy-Boy', 'Smullers', 'Starbucks',
    ]);
    for (const plek of [...zoek('winkel'), ...zoek('kaartautomaat')]) expect(navigatie.route(plein, plek), plek.id).not.toBeNull();
  });
});
