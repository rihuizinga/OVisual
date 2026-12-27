import { expect, test } from 'vitest';
import type * as THREE from 'three';
import type { Stoelplek } from '../plan/typen';
import { Spoorbocht } from '../vorm/spoorbocht';
import { maakZitters } from './maakZitters';

const LENGTE = 160;
const STOELEN = Array.from({ length: 150 }, (_, rij) => [-1.1, -0.6, 0.6, 1.1].map((opzij): Stoelplek =>
  ({ langs: 5 + rij, opzij, hoogte: 1, kijk: [1, 0], klasse: 2 }))).flat();

const RUIMTE = { stoelen: STOELEN, vloeren: [], lokaal: () => ({ vloeren: [], hindernissen: [], zitplekken: [], rolstoelplekken: [] }) };

async function maak() {
  const bocht = new Spoorbocht(LENGTE);
  bocht.leg((langs) => ({ x: 1000 + langs, z: 50, dx: 1, dz: 0 }), -8);
  const zitters = maakZitters(bocht, RUIMTE, { drukte: 1, zaad: 5 });
  // Zonder werker is na één tel bekend dat de kleren hier gemaakt moeten worden.
  await Promise.resolve();
  await Promise.resolve();
  /** Loop `beelden` lang op deze plek en tel wie er getekend wordt. */
  const kijk = (langs: number, opzij = 0, beelden = 200) => {
    for (let i = 0; i < beelden; i++) zitters.ververs(1 / 30, bocht.naarWereld({ langs, opzij, hoogte: 1 }));
    const vellen = zitters.groep.children[0]!.children as THREE.Mesh<THREE.InstancedBufferGeometry>[];
    return Math.max(...vellen.map(({ geometry, visible }) => (visible ? geometry.instanceCount : 0)));
  };
  return { zitters, kijk };
}

test('tekent alleen mensen dichtbij, en op afstand van de trein niemand', async () => {
  const { zitters, kijk } = await maak();
  expect(zitters.bezet.stoelen.size).toBeGreaterThan(100);
  expect(kijk(80)).toBeGreaterThan(0);
  expect(zitters.groep.children[0]!.children.filter(({ visible }) => visible).length).toBeLessThan(60);
  expect(zitters.groep.visible).toBe(true);
  kijk(80, 60, 1);
  expect(zitters.groep.visible).toBe(false);
  zitters.opruimen();
});

test('door de trein lopen maakt geen nieuwe kleren of figuren', async () => {
  const { zitters, kijk } = await maak();
  kijk(10);
  const vooraf = zitters.groep.children[0]!.children.length;
  for (let langs = 10; langs < 150; langs += 5) kijk(langs, 0, 20);
  expect(zitters.groep.children[0]!.children.length).toBe(vooraf);
  zitters.opruimen();
});
