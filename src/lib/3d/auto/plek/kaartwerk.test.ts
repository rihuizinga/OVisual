import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { pakUit } from '@/lib/wegen/inpakken';
import station from '@/services/omgeving/kaarten/DT.json';
import type { Geparkeerd } from '../typen';
import { maakKaarten, type Kaartopzet, type Wijk } from './kaartwerk';

function wijk(naam: string): Wijk {
  const { grond, spullen } = JSON.parse(readFileSync(`src/services/omgeving/kaarten/DT-${naam}.json`, 'utf8')) as
    { grond: Parameters<typeof pakUit>[0]; spullen: Wijk['spullen'] };
  return { grond: pakUit(grond), spullen };
}

test('in elke buitenwijk staan auto\'s waar je bent, een wijk wordt maar één keer gelezen, en ze gaan weer weg', () => {
  let autos: readonly Geparkeerd[] = [];
  const vul = vi.fn((alle: readonly Geparkeerd[]) => void (autos = alle));
  const opzet = { station: { midden: station.plattegrond.station, grond: () => 0 }, dicht: [], busbanen: [], routes: [] };
  const kaarten = maakKaarten(opzet as unknown as Kaartopzet, { *bereid() {}, vul, bijKaart() {} });
  const werk = () => {
    for (let i = 0; i < 4000; i++) kaarten.doe();
  };
  const [tanthof, voorhof] = [wijk('wijk-8-2'), wijk('wijk-6-2')];
  kaarten.zetWijken([tanthof]);
  werk();
  const eerst = autos.length;
  expect(eerst).toBeGreaterThan(50);
  const grond = kaarten.zoekers().length;
  expect(grond).toBeGreaterThan(5);
  kaarten.zetWijken([tanthof, voorhof]);
  // De auto's die er stonden blijven staan terwijl de volgende wijk gelezen wordt.
  expect(autos).toHaveLength(eerst);
  werk();
  expect(autos.length).toBeGreaterThan(eerst + 50);
  expect(kaarten.zoekers().length).toBeGreaterThan(grond);
  kaarten.zetWijken([]);
  expect(autos).toEqual([]);
}, 60_000);
