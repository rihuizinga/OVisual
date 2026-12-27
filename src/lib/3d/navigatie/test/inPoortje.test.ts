import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { bouwStationswereld } from '../../station/bouwStationswereld';
import kaart from '../../station/delft/testkaart.json';
import { maakDelft, MIDDAG, zetKlok } from '../../winkel/station/test/delfthulp';
import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis, Navigatie, Plaats, Vloer } from '../../wereld/typen';
import { inRand, naarRand, totRand2 } from '../rand';
import { beginRoute, maakNavigatie, volgRoute } from '../index';

beforeAll(() => zetKlok(MIDDAG));
afterAll(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const [LANGS, DWARS] = [[0.04, 0.35, 0.55, 0.96], [0.12, 0.5, 0.88]] as const;

/** Dichter bij een wand of paal kan niemand staan. */
const LIJF_M = 0.05;

/** Elke 25 centimeter een plek op een vloer die geen rechthoek is, zoals een halfronde helft van een draaideur. */
function rasterOp({ vlak, hoogte }: Vloer): Plaats[] {
  const rand = naarRand(vlak);
  const [xs, zs] = [vlak.map(([x]) => x), vlak.map(([, z]) => z)];
  const reeks = (maten: number[]) => {
    const van = Math.min(...maten);
    return Array.from({ length: Math.ceil((Math.max(...maten) - van) / 0.25) }, (_, i) => van + (i + 0.5) * 0.25);
  };
  return reeks(xs).flatMap((x) => reeks(zs).filter((z) => inRand(rand, x, z)).map((z) => ({ x, y: hoogte(x, z), z })));
}

/** Plekken over de hele vloer van een deur, ook vlak langs de rand. */
function plekkenOp(vloer: Vloer, hindernissen: readonly Hindernis[]): Plaats[] {
  const { vlak, hoogte } = vloer;
  const randen = hindernissen.map(({ vlak: om }) => naarRand(om));
  const inDeWeg = ({ x, z }: Plaats) => randen.some((rand) => inRand(rand, x, z) || totRand2(rand, x, z) < LIJF_M ** 2);
  if (vlak.length !== 4) return rasterOp(vloer).filter((plek) => !inDeWeg(plek));
  const [a, b, , d] = vlak as unknown as Record<0 | 1 | 2 | 3, Punt> & Iterable<Punt>;
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]) > Math.hypot(d[0] - a[0], d[1] - a[1]);
  return (lang ? LANGS : DWARS).flatMap((s) => (lang ? DWARS : LANGS).map((t) => {
    const [x, z] = [a[0] + (b[0] - a[0]) * s + (d[0] - a[0]) * t, a[1] + (b[1] - a[1]) * s + (d[1] - a[1]) * t];
    return { x, y: hoogte(x, z), z };
  })).filter((plek) => !inDeWeg(plek));
}

/** Loopt de route tot je op een vloer staat die niet deze deur is. */
function komtEruit(navigatie: Navigatie, route: readonly Plaats[], deur: Vloer): boolean {
  const loper = beginRoute(route[0]!, route);
  const buiten = () => ![null, deur].includes(navigatie.vloerBij(loper.plek));
  let stand = 'onderweg';
  for (let i = 0; i < 90 && stand === 'onderweg' && !buiten(); i++) stand = volgRoute(navigatie, loper, 1 / 15);
  return buiten() || stand === 'klaar';
}

interface Keuring {
  navigatie: Navigatie;
  deuren: readonly Vloer[];
  hindernissen: readonly Hindernis[];
  doelen: readonly Plaats[];
}

/** Elke plek op elke deur: met kaart kom je overal, zonder kaart in elk geval naar een van de doelen. */
function keur({ navigatie, deuren, hindernissen, doelen }: Keuring): string[] {
  const mis: string[] = [];
  for (const deur of deuren) {
    for (const plek of plekkenOp(deur, hindernissen)) {
      const meld = (wat: string) => mis.push(`${wat}: ${deur.id} ${plek.x.toFixed(2)}, ${plek.z.toFixed(2)}`);
      for (const metKaart of [false, true]) {
        const routes = doelen.map((doel) => navigatie.route(plek, doel, { metKaart }));
        const gevonden = routes.filter((route) => route !== null);
        if (gevonden.length < (metKaart ? doelen.length : 1)) meld(metKaart ? 'geen weg met kaart' : 'geen weg');
        if (!gevonden.every((route) => komtEruit(navigatie, route, deur))) meld('komt er niet uit');
      }
    }
  }
  return mis;
}

const isDeur = ({ soort }: Vloer) => soort === 'deur';

describe('wie stilstaat in een deur of poortje, vindt een weg eruit', () => {
  it('op elke deur, elk dicht poortje en elke dichte liftdeur van station Delft', () => {
    const station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { poortjesDicht: true })!;
    const [straat, perron] = ['ingang', 'wachtplek'].map((soort) => station.plekken.find((plek) => plek.soort === soort)!);
    const deuren = station.vloeren.filter(isDeur);
    expect(deuren.filter(({ poort }) => poort).length).toBeGreaterThan(10);
    // Aan de kant van de fietsenstalling is de straat boven de helling de uitgang.
    const stalling = station.plekken.find(({ id }) => id === 'stalling-boven')!;
    const { hindernissen } = station;
    expect(keur({ navigatie: maakNavigatie(station), deuren, hindernissen, doelen: [straat!, perron!, stalling] })).toEqual([]);
    station.opruimen();
  }, 120_000);

  it('op elke deur van de winkels in Delft, ook als het poortje achter je dichtging', () => {
    const { navigatie, winkels, station, opruimen } = maakDelft(4, 0);
    const deuren = winkels.vloeren().filter(isDeur);
    expect(deuren.length).toBeGreaterThan(1);
    const doelen = [station.plekken.find(({ soort }) => soort === 'ingang')!];
    expect(keur({ navigatie, deuren, hindernissen: winkels.hindernissen(), doelen })).toEqual([]);
    opruimen();
  });
});
