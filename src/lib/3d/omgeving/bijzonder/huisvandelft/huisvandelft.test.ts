import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakHuisVanDelft } from '.';
import { tredenVan } from './kruin';
import { KRUINEN } from './kruinen';
import { GEVELS, HOEK, INHAM_M, krimp, laatsteRij, LANGS, OMTREK, OPENINGEN, RIJHOOGTE, TERUG_M } from './maten';
import { openingshoogte, regelstukken } from './opening';
import { maakRaster } from './raster';

const stand = { lampen: { value: 0 }, vrij: { value: 0 } };
const vlak = (omtrek: readonly (readonly [number, number])[]) =>
  Math.abs(omtrek.reduce((som, [x, z], i) => {
    const [nx, nz] = omtrek[(i + 1) % omtrek.length]!;
    return som + x * nz - nx * z;
  }, 0)) / 2;

test('een vak is overal ongeveer drie meter breed, zoals de stijlen in de BAG', () => {
  for (const { a, b, vakken } of GEVELS) expect(Math.hypot(b[0] - a[0], b[1] - a[1]) / vakken).toBeCloseTo(3, 0);
});

test('de verdieping achter de toppen ligt rondom naar binnen', () => {
  const binnen = krimp(OMTREK, TERUG_M);
  expect(vlak(binnen)).toBeLessThan(vlak(OMTREK) - 400);
  expect(vlak(krimp(OMTREK, INHAM_M))).toBeGreaterThan(vlak(binnen));
  expect(vlak(krimp(OMTREK, [0, 0, 0, 0]))).toBeCloseTo(vlak(OMTREK), 3);
});

test('de daklijn loopt van links naar rechts over de gevel, en blijft bij de gemeten hoogte van 20,6 meter', () => {
  for (const kruin of KRUINEN) {
    const treden = tredenVan(kruin);
    for (const { van, tot, y } of treden) {
      expect(tot).toBeGreaterThan(van);
      expect(y).toBeGreaterThan(RIJHOOGTE[laatsteRij(kruin.gevel) + 1]! + 0.5);
      expect(y).toBeLessThan(21.5);
    }
    expect(treden[0]!.van).toBeGreaterThanOrEqual(0);
    expect(treden.at(-1)!.tot).toBeLessThanOrEqual(GEVELS.find(({ naam }) => naam === kruin.gevel)!.vakken);
  }
});

test('aan het water staan drie trapgevels: omhoog naar een smalle top en weer omlaag', () => {
  const gevels = KRUINEN.filter(({ gevel }) => gevel === 'noord');
  expect(gevels).toHaveLength(3);
  for (const gevel of gevels) {
    const treden = tredenVan(gevel);
    const top = treden.findIndex(({ y }) => y === Math.max(...treden.map((tree) => tree.y)));
    expect(treden[top]!.tot - treden[top]!.van).toBeLessThan(1.2);
    treden.slice(1).forEach(({ y }, i) => expect(Math.sign(y - treden[i]!.y)).toBe(i < top ? 1 : -1));
    expect(top).toBeGreaterThan(1);
    expect(treden.length - top).toBeGreaterThan(2);
  }
});

test('een opening houdt zijn eigen bovenrand: daaronder staat geen stijl en loopt geen regel', () => {
  for (const { gevel, profiel } of OPENINGEN) {
    const [eerste, laatste] = [profiel[0]![0], profiel.at(-1)![0]];
    expect(laatste - eerste).toBe(6);
    for (let i = 1; i < profiel.length; i++) expect(profiel[i]![0]).toBeGreaterThanOrEqual(profiel[i - 1]![0]);
    expect(openingshoogte(gevel, eerste + 3.1)).toBeGreaterThan(RIJHOOGTE[3]!);
    const stukken = regelstukken(gevel, RIJHOOGTE[1]!, [0, 32]);
    expect(stukken.some(([van, tot]) => tot > eerste + 0.01 && van < laatste - 0.01)).toBe(false);
  }
  expect(regelstukken('oost', RIJHOOGTE[5]!, [0, 32])).toEqual([[0, 32]]);
  const plein = GEVELS[0]!;
  const stijlen = maakRaster().balken.filter(({ richting, maat }) =>
    richting[0] * LANGS[0] + richting[1] * LANGS[1] > 0.999 && maat[1] > 3 && maat[0] < 1);
  const deel = 6 / plein.vakken;
  const erin = stijlen.filter(({ midden }) => Math.hypot(midden[0] - plein.b[0] * deel, midden[2] - plein.b[1] * deel) < 0.8);
  expect(erin.length).toBeGreaterThan(0);
  for (const { midden, maat } of erin) expect(midden[1] - maat[1] / 2).toBeGreaterThan(10);
});

test('het gebouw bestaat alleen in de buurt, blijft licht en ruimt zichzelf op', () => {
  const huis = maakHuisVanDelft(stand);
  expect(huis.verplaats({ lat: 52.089, lng: 5.11 })).toBeNull();
  const vorm = huis.verplaats(HOEK)!;
  let driehoeken = 0;
  let weg = 0;
  (vorm as THREE.LOD).levels[0]!.object.traverse((deel) => {
    if (!(deel instanceof THREE.Mesh)) return;
    const { index, attributes } = (deel as THREE.Mesh).geometry;
    driehoeken += ((index?.count ?? attributes.position!.count) / 3) * (deel instanceof THREE.InstancedMesh ? deel.count : 1);
    (deel as THREE.Mesh).geometry.addEventListener('dispose', () => weg++);
  });
  expect(driehoeken).toBeLessThan(5000);
  const groep = new THREE.Group().add(vorm);
  expect(huis.verplaats({ lat: 52.089, lng: 5.11 })).toBeNull();
  expect([groep.children.length, weg > 0]).toEqual([0, true]);
});
