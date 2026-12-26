import { expect, test, vi } from 'vitest';
import type { Lusbron } from '@/lib/3d/geluid/typen';
import { maakStraatklank, type Rijdendebus, type Rijdendefiets } from './straat';

function proef() {
  const lussen = new Set<Lusbron>();
  const speel = vi.fn();
  const klank = maakStraatklank({
    speel, voegTorenToe: vi.fn(), voegOrgelToe: vi.fn(), poortalarm: vi.fn(),
    voegToe(bron) {
      lussen.add(bron);
      return () => void lussen.delete(bron);
    },
  });
  const getal = (x: number | (() => number) | undefined) => (typeof x === 'function' ? x() : x ?? 1);
  const klinkt = () => [...lussen].filter(({ sterkte, volume }) => getal(sterkte) * getal(volume) > 0).map(({ soort }) => soort);
  return { lussen, speel, klank, klinkt, getal };
}
const HIER = { x: 1, y: 0, z: 2 };

test('trappen, uitrollen en remmen klinken elk op hun eigen moment', () => {
  const { klank, klinkt, lussen } = proef();
  let fiets: Rijdendefiets | null = null;
  const weg = klank.volgFiets('mijn', () => fiets);
  expect(klinkt()).toEqual([]);
  fiets = { plek: HIER, snelheid: 5, trapt: true };
  expect(klinkt()).toEqual(['fietstrap']);
  fiets = { plek: HIER, snelheid: 5, trapt: false };
  expect(klinkt()).toEqual(['fiets']);
  fiets = { plek: HIER, snelheid: 4, trapt: false, remt: true };
  expect(klinkt()).toEqual(['fiets', 'fietsrem']);
  fiets = { plek: HIER, snelheid: 0, remt: true };
  expect(klinkt()).toEqual([]);
  weg();
  expect(lussen.size).toBe(0);
});

test('de fiets van een ander is zachter dan de jouwe', () => {
  const { klank, lussen, getal } = proef();
  klank.volgFiets('ander', () => ({ plek: HIER, snelheid: 4 }), { ander: true });
  expect([...lussen].every(({ volume }) => getal(volume) < 1)).toBe(true);
});

test('stap je in de bus, dan verhuist de motor van buiten naar binnen', () => {
  const { klank, lussen, getal } = proef();
  const bus: Rijdendebus = { plek: HIER, snelheid: 0, binnen: false };
  klank.volgBus(1, () => bus);
  const hoorbaar = () => [...lussen].filter(({ volume }) => getal(volume) > 0).map(({ zone }) => zone);
  expect(hoorbaar()).toEqual(['station']);
  bus.binnen = true;
  expect(hoorbaar()).toEqual(['trein']);
});

test('losse klanken van fiets, bus en duiven klinken op hun plek', () => {
  const { klank, speel } = proef();
  klank.fiets('slot', HIER);
  klank.bus('stopknop', HIER, true);
  klank.duivenVliegenOp(HIER);
  expect(speel.mock.calls).toEqual([['fietsslot', HIER], ['stopknop', HIER, 'trein'], ['duifvlucht', HIER]]);
});

test('een leeg terras is stil', () => {
  const { klank, klinkt } = proef();
  let mensen = 0;
  klank.voegTerrasToe(HIER, () => mensen);
  expect(klinkt()).toEqual([]);
  mensen = 8;
  expect(klinkt()).toEqual(['geroezemoes', 'servies']);
});
