import { describe, expect, it } from 'vitest';
import type { Hindernis, Navigatie, Plaats, Vloer } from '../../wereld/typen';
import { beginRoute, maakDrukte, maakNavigatie, maakPoorten, routeMetReden, volgRoute, type Loper } from '../index';
import { poortmaat, voorbij } from '../vloeren/poort';
import { langs, maakToeval, vierkant, vloer } from './hulp';

const SEC = 1 / 30;
const p = (x: number, z: number): Plaats => ({ x, y: 0, z });
const kastje = (x: number): Hindernis => ({ vlak: vierkant(x - 0.1, 8.9, x + 0.1, 11.1), van: 0, tot: 1.1 });

/** Straat, hal, een rij poortjes, nog een stuk hal en het perron. `in`: de hal in, `uit`: eruit, `beide`: de brede. */
function maakStation(soorten: readonly ('in' | 'uit' | 'beide')[]) {
  const open = new Map<string, number>();
  const poorten = soorten.map((soort, i): Vloer => vloer(`poortje-${soort}-${i}`, 'deur', vierkant(5.1 + i, 8.9, 5.9 + i, 11.1), 0, {
    open: () => open.has(`poortje-${soort}-${i}`),
    poort: { richting: [0, soort === 'uit' ? -1 : 1], ...(soort === 'beide' ? { beide: true as const } : {}) },
  }));
  const eind = 5 + soorten.length;
  const navigatie = maakNavigatie({
    vloeren: [
      vloer('straat', 'straat', vierkant(0, -15, 20, 0)), vloer('hal', 'hal', vierkant(0, 0, 20, 8.9)),
      vloer('achter', 'hal', vierkant(0, 11.1, 20, 20)), vloer('perron', 'perron', vierkant(0, 20, 20, 30)), ...poorten,
    ],
    hindernissen: Array.from({ length: eind - 4 }, (_, i) => kastje(5 + i)),
  });
  const gebeurd: string[] = [];
  const regel = maakPoorten(poorten, (poort) => {
    gebeurd.push(poort.id);
    open.set(poort.id, 0.4);
  }, (poort) => void open.delete(poort.id));
  return { navigatie, poorten, open, regel, gebeurd };
}
type Station = ReturnType<typeof maakStation>;

/** Laat iedereen lopen, en noteert wie er een poortje de verkeerde kant op of dicht door gaat. */
function loop({ navigatie, poorten, open, regel }: Station, lopers: Loper[], maxSec: number) {
  const [klaar, fout] = [new Set<Loper>(), new Set<string>()];
  const drukte = maakDrukte();
  let sec = 0;
  for (; sec < maxSec && klaar.size < lopers.length; sec += SEC) {
    drukte.zet(lopers.filter((loper) => !klaar.has(loper)));
    for (const loper of lopers) {
      if (klaar.has(loper)) continue;
      const van = loper.plek;
      const stand = volgRoute(navigatie, loper, SEC, drukte, undefined, regel);
      if (stand === 'klaar') klaar.add(loper);
      if (stand === 'vast') fout.add(`vast bij ${van.x.toFixed(1)}, ${van.z.toFixed(1)}`);
      for (const poort of poorten) {
        const maat = poortmaat(poort);
        const [voor, na] = [voorbij(maat, van), voorbij(maat, loper.plek)];
        if (Math.abs(loper.plek.x - maat.x) > 0.5 || voor * na > 0 || voor === na) continue;
        if (na < voor && !poort.poort?.beide) fout.add(`tegen het kruis in bij ${poort.id}`);
        if (!open.has(poort.id)) fout.add(`door een dicht poortje bij ${poort.id}`);
      }
    }
  }
  return { klaar: klaar.size, fout: [...fout], sec };
}

const loperVan = (navigatie: Navigatie, van: Plaats, naar: Plaats, tempo = 1.35) =>
  beginRoute(van, navigatie.route(van, naar, { metKaart: true })!, tempo, 0, { metKaart: true });

describe('poortjes die dicht zijn', () => {
  it('geven alleen een route aan wie kan inchecken, en anders de reden', () => {
    const { navigatie } = maakStation(['in', 'uit', 'beide']);
    expect(navigatie.route(p(3, -10), p(3, 25))).toBeNull();
    expect(navigatie.zonderKaart()).toBe(1);
    expect(routeMetReden(navigatie, p(3, -10), p(3, 25)).reden).toBe('geen kaart');
    const eerder = navigatie.zonderKaart();
    expect(navigatie.route(p(3, -10), p(3, 25), { metKaart: true })).not.toBeNull();
    expect(navigatie.zonderKaart()).toBe(eerder);
  });

  it('lopen alleen met de groene pijl mee', () => {
    const { navigatie } = maakStation(['in', 'uit']);
    const door = (van: Plaats, naar: Plaats) =>
      langs(navigatie.route(van, naar, { metKaart: true }) ?? []).filter(({ z }) => z > 9 && z < 11).map(({ x }) => Math.floor(x));
    expect(new Set(door(p(6.5, -10), p(6.5, 25)))).toEqual(new Set([5]));
    expect(new Set(door(p(5.5, 25), p(5.5, -10)))).toEqual(new Set([6]));
    expect(maakStation(['uit']).navigatie.route(p(3, -10), p(3, 25), { metKaart: true })).toBeNull();
  });

  it('gaan open voor wie ervoor staat: één keer inchecken per persoon', () => {
    const station = maakStation(['in', 'uit', 'beide']);
    for (const [van, naar] of [[p(3, -10), p(3, 25)], [p(3, 25), p(3, -10)]] as const) {
      expect(loop(station, [loperVan(station.navigatie, van, naar)], 90)).toMatchObject({ klaar: 1, fout: [] });
    }
    expect(station.gebeurd).toHaveLength(2);
  });

  it('blijven dicht voor wie erdoor duwt', () => {
    const { navigatie } = maakStation(['in', 'beide']);
    const toeval = maakToeval(5);
    let plek = p(5.5, 8);
    for (let i = 0; i < 600; i++) plek = navigatie.stap(plek, (toeval() - 0.5) * 0.4, toeval() * 0.3);
    expect(plek.z).toBeLessThan(9.2);
  });
});

it('nog naast het poortje: eerst eromheen tot je ervoor staat, niet recht tegen het glas', () => {
  let [open, keren] = [false, 0];
  const poort = vloer('poortje', 'deur', vierkant(5.1, 8.9, 5.9, 11.1), 0, { open: () => open, poort: { richting: [0, 1], beide: true } });
  const navigatie = maakNavigatie({
    vloeren: [vloer('hal', 'hal', vierkant(0, 0, 20, 11.1), 0, { gaten: [vierkant(5.1, 8.9, 5.9, 11.1)] }),
      vloer('achter', 'hal', vierkant(5, 11.1, 6, 13)), poort],
    hindernissen: [kastje(5), kastje(6), { vlak: vierkant(6, 11, 20, 11.2), van: 0, tot: 1.1 }],
  });
  const regel = maakPoorten([poort], () => void ([open, keren] = [true, keren + 1]), () => void (open = false));
  const loper = loperVan(navigatie, p(6.8, 10.3), p(5.5, 12.6));
  let stand = 'onderweg';
  for (let i = 0; stand === 'onderweg' && i < 900; i++) stand = volgRoute(navigatie, loper, SEC, undefined, undefined, regel);
  expect([stand, keren]).toEqual(['klaar', 1]);
  expect(loper.plek.z).toBeGreaterThan(12);
});

describe('drukte bij de poortjes', () => {
  const groep = ({ navigatie }: Station, aantal: number, naarBinnen: boolean, zaad: number) => {
    const toeval = maakToeval(zaad);
    return Array.from({ length: aantal }, (_, i) => {
      const [buiten, binnen] = [p(2 + toeval() * 12, 1 + (i % 5) * 1.3), p(1 + i * 1.7, 27)];
      const [van, naar] = naarBinnen ? [buiten, binnen] : [p(1 + i * 1.7, 13 + (i % 5) * 1.3), p(1 + i * 1.7, -10)];
      return loperVan(navigatie, van, naar, 1.1 + toeval() * 0.5);
    });
  };

  it.each([1, 2, 3, 4, 5, 6])('tien mensen naar binnen door drie poortjes (%s)', (zaad) => {
    const station = maakStation(['in', 'in', 'beide']);
    expect(loop(station, groep(station, 10, true, zaad), 90)).toMatchObject({ klaar: 10, fout: [] });
    expect(station.gebeurd).toHaveLength(10);
  });

  it.each([1, 2, 3, 4, 5, 6])('tien erin en tien eruit door dezelfde rij (%s)', (zaad) => {
    const station = maakStation(['in', 'beide', 'uit']);
    const mensen = [...groep(station, 10, true, zaad), ...groep(station, 10, false, zaad + 20)];
    expect(loop(station, mensen, 150)).toMatchObject({ klaar: 20, fout: [] });
    expect(station.gebeurd).toHaveLength(20);
  });

  it('wie verdwijnt terwijl hij aan de beurt is, houdt de rij niet op', () => {
    const station = maakStation(['in']);
    const [weg, ...rest] = groep(station, 4, true, 3) as [Loper, ...Loper[]];
    for (let i = 0; i < 900 && weg.poort?.fase !== 'door'; i++) volgRoute(station.navigatie, weg, SEC, undefined, undefined, station.regel);
    expect(weg.poort?.fase).toBe('door');
    expect(loop(station, rest, 90)).toMatchObject({ klaar: 3, fout: [] });
  });
});
