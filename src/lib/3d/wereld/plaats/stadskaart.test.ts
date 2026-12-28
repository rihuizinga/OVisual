import { expect, test } from 'vitest';
import type { Straatkaart, Straatstuk } from '../../navigatie';
import { maakProjectie, maakTerugprojectie } from '../../spoor/wereld';
import type { Punt } from '../../spoor/spoorpad';
import type { Vloer } from '../typen';
import { maakOmstraat } from './omstraat';
import type { Gebied } from './panden';
import { maakStadskaart } from './stadskaart';

const MIDDEN = { lat: 52, lng: 4.35 };
const op = (x: number, z: number): [number, number] => {
  const { lat, lng } = maakTerugprojectie(MIDDEN)([x, z]);
  return [lat, lng];
};
const stoep = (x1: number, z1: number, x2: number, z2: number) => ({
  functie: 'voetpad', oppervlak: null, hoogte: 0, randen: [[op(x1, z1), op(x2, z1), op(x2, z2), op(x1, z2), op(x1, z1)]],
});
/** Een stoep die bij het station begint en `ver` meter naar het oosten loopt. */
const aanbouw = (ver: number) => ({
  kaart: {
    wegdelen: [stoep(170, -5, ver, 5)], terrein: [], paden: [], naar: maakProjectie(MIDDEN),
    plattegrond: { station: MIDDEN, sporen: [], perrons: [], paden: [] },
  } as unknown as Straatkaart,
  gebied: [170, -20, ver, 20] as Gebied,
});

test('gaat er een ander stuk stad liggen, dan ligt er geen moment niets onder je voeten', async () => {
  const stukken: Straatstuk[] = [];
  const vloer = { id: 'stoep:plein', vlak: [[-180, -180], [185, -180], [185, 180], [-180, 180]], hoogte: () => 0 } as unknown as Vloer;
  const stad = maakStadskaart({ gebied: [-180, -180, 180, 180], vloeren: [vloer], stukken, spoor: [], begin: { x: 0, y: 0, z: 0 } });
  const onderJou = new Map<string, readonly Punt[]>();
  const omstraat = maakOmstraat({
    voegToe({ vloeren }) {
      for (const { id, vlak } of vloeren) onderJou.set(id, vlak);
      return () => vloeren.forEach(({ id }) => onderJou.delete(id));
    },
  }, stukken);
  const ik = { x: 253, y: 0, z: 0 };
  const ligt = () => [...onderJou.values()].filter((vlak) => {
    const xen = vlak.map(([x]) => x);
    return Math.min(...xen) <= ik.x && Math.max(...xen) >= ik.x;
  }).length;
  let minst = Infinity;
  async function wacht(tot: () => boolean) {
    for (let i = 0; i < 3000 && !tot(); i++) {
      stad.werk(4, true);
      omstraat.werk(ik, 4);
      minst = Math.min(minst, ligt());
      await new Promise((verder) => setTimeout(verder, 0));
    }
    expect(tot()).toBe(true);
  }

  stad.breidUit(aanbouw(300));
  await wacht(() => ligt() > 0);
  const enkel = ligt();
  const eerst = new Set(onderJou.keys());
  expect(stad.erin([400, 0])).toBe(false);

  minst = Infinity;
  stad.breidUit(aanbouw(500));
  await wacht(() => stad.erin([400, 0]) && [...onderJou.keys()].every((id) => !eerst.has(id)));
  expect(minst).toBeGreaterThan(0);
  // Het oude ligt er niet dubbel onder.
  expect(ligt()).toBe(enkel);

  stad.breidUit(null);
  await wacht(() => ligt() === 0);
  expect(stukken).toEqual([]);
}, 30_000);
