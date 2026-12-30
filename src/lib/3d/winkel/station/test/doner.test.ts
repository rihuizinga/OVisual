import { afterEach, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { ligtIn } from '../../../spoor/wereld';
import kaart from '../../../station/delft/testkaart.json';
import { meetSporen } from '../../../station/delft/plan';
import type { Plaats } from '../../../wereld/typen';
import { isBinnen } from '../wanden';
import { DICHT, maakDelft, MIDDAG, zetKlok, type Delft } from './delfthulp';

const DONER = 'The Döner Company';
const ROLSTOEL = { rolstoel: true, metKaart: true } as const;
const { stelsel } = meetSporen(kaart as unknown as Plattegrond)!;
const op = (v: number, u: number, y = 0.03): Plaats => {
  const [x, z] = stelsel.naarWereld(v, u);
  return { x, y, z };
};
/** Voor de deur naast de Kiosk, en in de noordhal voor de deur schuin tegenover Starbucks. */
const [KIOSKKANT, NOORDKANT] = [op(7.5, -38), op(-2, -55.2)];
/** Om het eiland heen: grote hal, gang langs het glas, eerste zijgang, noordhal. */
const ROND = [op(3.5, -38), op(15.4, -38.6), op(13.4, -50), op(6, -65), op(-3, -62), NOORDKANT, op(-3, -40), op(3.5, -38)];
let delft: Delft | null = null;

afterEach(() => {
  delft?.opruimen();
  delft = null;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function begin(tijd: string) {
  zetKlok(tijd);
  delft = maakDelft(4, 0, false, false, [DONER]);
  const pand = delft.station.winkels.find(({ naam }) => naam === DONER)!.pand;
  const lengte = (van: Plaats, naar: Plaats, wensen = {}) => {
    const route = delft!.navigatie.route(van, naar, wensen);
    if (!route) return Infinity;
    return [van, ...route].slice(1).reduce((som, plek, i) => {
      const vorig = [van, ...route][i]!;
      return som + Math.hypot(plek.x - vorig.x, plek.z - vorig.z);
    }, 0);
  };
  return { ...delft, pand, lengte };
}
const recht = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

test('je loopt door The Döner Company heen, van de deur naast de Kiosk naar die tegenover Starbucks en terug', () => {
  const { speler, loop, wacht, pand, navigatie, lengte } = begin(MIDDAG);
  const binnen = navigatie.stap(op(7.5, -53.4), 0, 0);
  expect(isBinnen(pand, binnen)).toBe(true);
  for (const deur of [KIOSKKANT, NOORDKANT]) {
    // Rechtstreeks door die deur, niet om het eiland heen.
    expect(lengte(deur, binnen)).toBeLessThan(recht(deur, binnen) * 1.35 + 1);
    speler.verplaats({ ...deur, hoek: 0 });
    wacht(0.3);
    expect(loop(binnen)).toBeLessThan(0.6);
    expect(loop(deur)).toBeLessThan(0.6);
  }
});

test('The Döner Company is een eiland: je loopt er aan alle kanten omheen, ook met een rolstoel en als de zaak dicht is', () => {
  for (const tijd of [MIDDAG, DICHT]) {
    const { lengte, speler, loop } = begin(tijd);
    speler.verplaats({ ...ROND[0]!, hoek: 0 });
    ROND.slice(1).forEach((naar, i) => {
      const van = ROND[i]!;
      for (const wensen of [{}, ROLSTOEL]) {
        expect(lengte(van, naar, wensen), `stuk ${i} ${tijd}`).toBeLessThan(recht(van, naar) * 1.35 + 1);
        expect(lengte(naar, van, wensen), `stuk ${i} terug ${tijd}`).toBeLessThan(recht(van, naar) * 1.35 + 1);
      }
      expect(loop(naar), `lopen ${i}`).toBeLessThan(0.6);
    });
    delft!.opruimen();
    delft = null;
    vi.useRealTimers();
    vi.restoreAllMocks();
  }
});

test('is The Döner Company dicht, dan kun je ook de gang naast de Kiosk niet in', () => {
  const { navigatie, pand, station } = begin(DICHT);
  const gang = op(7.5, -42);
  station.ververs(3, KIOSKKANT);
  expect(isBinnen(pand, gang)).toBe(true);
  expect(navigatie.route(KIOSKKANT, op(7.5, -53.4))).toBeNull();
  expect(navigatie.route(KIOSKKANT, NOORDKANT)!.some((plek) => isBinnen(pand, plek))).toBe(false);
});

test('met een rolstoel kom je door beide deuren bij alles in The Döner Company', () => {
  const { winkels, zetNeer, wacht, navigatie } = begin(MIDDAG);
  const zaak = winkels.winkels.find(({ naam }) => naam === DONER)!;
  zetNeer(zaak.plekken.buiten);
  wacht(1);
  const dingen = winkels.bedienbaar().filter(({ id, sta }) => id.startsWith(zaak.id) && sta);
  expect(dingen.length).toBeGreaterThan(5);
  const mis = dingen.filter(({ sta }) => [KIOSKKANT, NOORDKANT].some((van) =>
    !navigatie.route(van, sta!(), ROLSTOEL) || !navigatie.route(sta!(), van, ROLSTOEL)));
  expect(mis.map(({ id }) => id)).toEqual([]);
});

test('de camera kijkt vanuit de gang niet achter de wanden', () => {
  const { winkels, zetNeer, wacht } = begin(MIDDAG);
  zetNeer({ ...op(7.5, -42), hoek: 0 });
  wacht(0.3);
  const { x, z } = op(12.9, -50);
  expect(winkels.hindernissen().some(({ vlak }) => ligtIn([x, z], [...vlak]))).toBe(true);
});
