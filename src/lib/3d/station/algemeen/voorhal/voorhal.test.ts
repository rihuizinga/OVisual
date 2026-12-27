import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Plaats } from '../../../wereld/typen';
import { bouwStationswereld } from '../../bouwStationswereld';
import { maakNavigatie } from '../../../navigatie';
import { ligtBinnen } from '../../basis/vlakzoeker';
import { laadKaart } from '../proef/laad';
import { legOmweg } from './omweg';
import { VOORHALLEN } from './voorhallen';

const VOORHAL = VOORHALLEN.GV!;

describe('de omweg door de hal', () => {
  const naar = ([v, u]: readonly [number, number, number]): [number, number] => [v, u];
  const terug = ([v, u]: readonly [number, number]) => [v, u] as const;
  const helling = { soort: 'pad' as const, punten: [[-32, -11, -1], [-60, -14, 0]] as [number, number, number][] };

  test('één schuine lijn door het gebouw wordt een vlak pad, twee trappen en weer een vlak pad', () => {
    const paden = legOmweg([helling], VOORHAL, naar, terug);
    expect(paden.filter(({ soort }) => soort === 'trap')).toHaveLength(2);
    for (const { soort, punten } of paden) expect(new Set(punten.map(([, , niveau]) => niveau)).size).toBe(soort === 'trap' ? 2 : 1);
    expect(paden[0]!.punten[0]).toEqual([-60, -14, 0]);
    expect(paden.at(-1)!.punten.at(-1)).toEqual([-32, -11, -1]);
  });

  test('zonder zo’n lijn blijven de paden zoals ze zijn', () => {
    const vlak = { ...helling, punten: [[-32, -11, 0], [-60, -14, 0]] as [number, number, number][] };
    expect(legOmweg([vlak], VOORHAL, naar, terug)).toEqual([vlak]);
  });
});

describe('Den Haag HS', () => {
  let station: NonNullable<ReturnType<typeof bouwStationswereld>>;
  let navigatie: ReturnType<typeof maakNavigatie>;
  const zoek = (soort: string) => station.plekken.filter((plek) => plek.soort === soort);
  beforeAll(() => {
    // Een winkel die dicht is, kun je niet in: daarom een gewone woensdagochtend.
    vi.useFakeTimers({ now: new Date('2026-12-16T09:00:00Z'), toFake: ['Date'] });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const { plattegrond, voorzieningen } = laadKaart('GV');
    station = bouwStationswereld(plattegrond, 'GV', { algemeen: true, voorzieningen, poortjesDicht: true })!;
    navigatie = maakNavigatie(station);
  });
  afterAll(() => {
    station.opruimen();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test('van beide straten kom je alleen langs de poortjes bij de treinen, en ook weer terug', () => {
    expect(zoek('ingang')).toHaveLength(2);
    for (const { id } of station.perrons) {
      const perron = zoek('wachtplek').find(({ vloer }) => vloer === id)!;
      for (const ingang of zoek('ingang')) {
        for (const [van, tot] of [[ingang, perron], [perron, ingang]] as const) {
          expect(navigatie.route(van, tot), `${van.id} naar ${tot.id}`).toBeNull();
          expect(navigatie.route(van, tot, { metKaart: true }), `${van.id} naar ${tot.id}`).not.toBeNull();
        }
      }
    }
  }, 60_000);

  test('in de hal zijn de echte winkels te bereiken', () => {
    const inHal = station.winkels.filter(({ soort }) => soort !== 'perronkiosk');
    expect(inHal.map(({ naam }) => naam).toSorted()).toEqual(['AH to go', 'Starbucks']);
    const [ingang] = zoek('ingang');
    for (const winkel of zoek('winkel')) expect(navigatie.route(ingang!, winkel as Plaats, { metKaart: true }), winkel.id).not.toBeNull();
  });

  test('het gebouw van de omgeving blijft staan, en onder de hal is de grond open', () => {
    expect(station.vervangt).toEqual([]);
    expect(station.gaten.length).toBeGreaterThan(0);
  });

  test('ook onder elke drempel ligt geen straat, in één vlak met de hal', () => {
    const drempels = station.vloeren.filter(({ id }) => id.startsWith('gang:drempel'));
    expect(drempels).toHaveLength(VOORHAL.deuren.length);
    const midden = ({ vlak: [a, , c] }: (typeof drempels)[number]) => [(a![0] + c![0]) / 2, (a![1] + c![1]) / 2] as const;
    const open = new Set(drempels.map((drempel) => station.gaten.findIndex((gat) => ligtBinnen(midden(drempel), gat))));
    expect(open.size).toBe(1);
    expect(open.has(-1)).toBe(false);
  });
});
