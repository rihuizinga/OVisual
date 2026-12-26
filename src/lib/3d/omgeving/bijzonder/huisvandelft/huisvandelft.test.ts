import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakHuisVanDelft } from '.';
import { GEVELS, HOEK, krimp, LAATSTE_RIJ, LANGS, OMTREK, OPENINGEN, RIJHOOGTE, TOPPEN } from './maten';
import { maakRaster } from './raster';
import { SOORT } from './typen';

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
  const binnen = krimp(OMTREK, 2);
  expect(vlak(binnen)).toBeLessThan(vlak(OMTREK) - 400);
  expect(vlak(krimp(OMTREK, 0))).toBeCloseTo(vlak(OMTREK), 3);
});

test('elke top rust op de gevel of op een lagere top, en past op zijn gevel', () => {
  for (const { gevel, kolommen: [van, tot], rijen: [rij] } of TOPPEN) {
    expect(tot).toBeLessThan(GEVELS.find(({ naam }) => naam === gevel)!.vakken);
    const steun = TOPPEN.some((lager) => lager.gevel === gevel && lager.rijen[0] === rij - 1
      && lager.kolommen[0] <= van && lager.kolommen[1] >= tot);
    expect(rij === LAATSTE_RIJ + 1 || steun).toBe(true);
  }
});

test('in een grote opening staat geen stijl of regel voor het glas', () => {
  const { balken, ruiten } = maakRaster();
  expect(ruiten.filter(({ soort }) => soort === SOORT.opening)).toHaveLength(OPENINGEN.reduce((n, { rijen: [a, b] }) => n + b - a + 1, 0));
  const plein = GEVELS[0]!;
  const langs = 6 / plein.vakken;
  const [x, z] = [plein.b[0] * langs, plein.b[1] * langs];
  const ervoor = balken.filter(({ midden, maat, richting }) =>
    richting[0] * LANGS[0] + richting[1] * LANGS[1] > 0.999
    && Math.hypot(midden[0] - x, midden[2] - z) < 2 + maat[0] / 2 && midden[1] - maat[1] / 2 < RIJHOOGTE[2]! - 0.5);
  expect(ervoor).toEqual([]);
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
