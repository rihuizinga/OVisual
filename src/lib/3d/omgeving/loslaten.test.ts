import * as THREE from 'three';
import { LRUCache, type TilesRenderer } from '3d-tiles-renderer';
import { expect, test, vi } from 'vitest';
import { haalOpnieuwNaUitval, laatVastLos, vergeetTegels, vergeetBestand } from './loslaten';
import { maakVormVan } from './pand/leesTegel';
import { pakIn } from './pand/pakIn';
import { verwerkTegel } from './pand/verwerkTegel';
import { knipInVakken } from './vakken';

/** Doet wat three.js doet bij het tekenen: elke rij één keer naar de grafische kaart, en dan melden dat het klaar is. */
function upload(vorm: THREE.BufferGeometry): number {
  let bytes = 0;
  for (const rij of [...Object.values(vorm.attributes), vorm.index]) {
    const data = rij instanceof THREE.InterleavedBufferAttribute ? rij.data : rij;
    if (!data) continue;
    bytes += data.array.byteLength;
    data.onUploadCallback();
  }
  return bytes;
}

const kaal = () => ({
  plek: new Float32Array([0, 0, 0, 10, 0, 0, 10, 8, 0, 0, 8, 0]), index: new Uint32Array([0, 1, 2, 0, 2, 3]),
  gebouw: new Uint16Array(4), panden: [{ bag: 'huis', bouwjaar: 1900, glasdak: false }],
});
const vorm = () => maakVormVan(pakIn(verwerkTegel(kaal(), { kenmerken: {}, kaart: [], foto: null })));

test('na het uploaden houden we geen bytes meer vast, en blijven aantal en grenzen bekend', () => {
  const tegel = new THREE.Mesh(vorm(), new THREE.MeshBasicMaterial());
  knipInVakken(tegel);
  const vak = (tegel.children[0] as THREE.Mesh).geometry;
  const aantal = vak.index!.count;
  expect(upload(vak)).toBeGreaterThan(0);
  expect(upload(vak)).toBe(0);
  expect(vak.index!.count).toBe(aantal);
  expect(vak.getAttribute('position').count).toBeGreaterThan(0);
  expect(vak.boundingBox!.max.y).toBeGreaterThan(7);
  expect(vak.boundingSphere!.radius).toBeGreaterThan(4);
});

test('een nieuwe kleur komt met een nieuwe vorm en is na het loslaten gewoon weer te knippen', () => {
  const tegel = new THREE.Mesh(vorm(), new THREE.MeshBasicMaterial());
  knipInVakken(tegel);
  upload((tegel.children[0] as THREE.Mesh).geometry);
  tegel.geometry = vorm();
  knipInVakken(tegel);
  expect(upload((tegel.children[0] as THREE.Mesh).geometry)).toBeGreaterThan(0);
});

test('komt de grafische kaart terug na uitval, dan vergeten we elke tegel zodat hij opnieuw geladen wordt, tot we stoppen', () => {
  const [canvas, vraagBeeld] = [new EventTarget() as HTMLCanvasElement, vi.fn()];
  const lruCache = new LRUCache();
  const vergeten: unknown[] = [];
  const laad = (tegel: object) => lruCache.add(tegel, () => vergeten.push(tegel));
  const tegels = [{ id: 1 }, { id: 2 }, { id: 3 }];
  tegels.forEach(laad);
  const stop = haalOpnieuwNaUitval(canvas, { lruCache } as unknown as TilesRenderer, vraagBeeld);
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  expect(vergeten).toEqual(tegels);
  expect(vraagBeeld).toHaveBeenCalledOnce();
  expect(tegels.map(laad)).toEqual([true, true, true]);
  stop();
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  expect(vergeten).toHaveLength(3);
});

test('wie zijn tegels loslaat, laat die van een ander in dezelfde voorraad staan', () => {
  const lruCache = new LRUCache();
  const [vertrokken, ander] = [[{ id: 1 }, { id: 2 }], { id: 3 }];
  const weg: object[] = [];
  [...vertrokken, ander].forEach((tegel) => lruCache.add(tegel, () => weg.push(tegel)));
  const traverse = (bij: (tegel: object) => boolean) => vertrokken.forEach(bij);
  vergeetTegels({ lruCache, traverse } as unknown as TilesRenderer);
  expect(weg).toEqual(vertrokken);
  expect(lruCache.has(ander)).toBe(true);
});

test('van een stuk stad dat getekend is, blijft het opgehaalde bestand niet hangen', () => {
  const tegel = { engineData: { scene: {}, metadata: { parser: {} } } };
  vergeetBestand(tegel);
  expect(tegel.engineData).toEqual({ scene: {}, metadata: null });
});

test('van een gebouw gaan alleen de grote vaste rijen weg, en daarna is het nog gewoon te tekenen', () => {
  const groot = new THREE.Mesh(new THREE.SphereGeometry(5, 100, 100));
  const klein = new THREE.Mesh(new THREE.BoxGeometry());
  const beweegt = new THREE.Mesh(new THREE.SphereGeometry(5, 100, 100));
  (beweegt.geometry.getAttribute('position') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  const gebouw = new THREE.Group().add(groot, klein, beweegt);
  const aantal = groot.geometry.index!.count;
  laatVastLos(gebouw);
  for (const { geometry } of [groot, klein, beweegt]) upload(geometry);
  expect(groot.geometry.getAttribute('position').array).toHaveLength(0);
  expect(groot.geometry.index!.count).toBe(aantal);
  expect(groot.geometry.boundingSphere!.radius).toBeCloseTo(5);
  expect(klein.geometry.getAttribute('position').array.length).toBeGreaterThan(0);
  expect(beweegt.geometry.getAttribute('position').array.length).toBeGreaterThan(0);
});

test('een bundel losse stukken weet na het loslaten nog waar elk stuk ligt', () => {
  const bol = new THREE.SphereGeometry(2, 60, 60).translate(9, 0, 0);
  const bundel = new THREE.BatchedMesh(1, bol.getAttribute('position').count, bol.index!.count);
  const nummer = bundel.addGeometry(bol);
  bundel.addInstance(nummer);
  laatVastLos(new THREE.Group().add(bundel));
  upload(bundel.geometry);
  const grens = bundel.getBoundingSphereAt(nummer, new THREE.Sphere())!;
  expect(grens.center.x).toBeCloseTo(9);
  expect(grens.radius).toBeCloseTo(2);
});
