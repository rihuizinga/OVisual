import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { ligtIn } from '../../../spoor/wereld';
import { BEKENDE_PANDEN } from '..';
import { VOET_M } from '../nagebouwd';
import { maakBlokken } from '.';
import { bouwBlokken, richtbaar } from './bouw';
import { BOUWDELEN, HOEK, SOORT } from './maten';

const vorm = bouwBlokken();
const plek = vorm.getAttribute('position');
const normaal = vorm.getAttribute('normal');
const midden = (rand: readonly (readonly [number, number])[]) =>
  rand.reduce(([a, b], [x, z]) => [a + x / rand.length, b + z / rand.length] as const, [0, 0] as readonly [number, number]);

test('de hoogten kloppen met de meting en het kantoor loopt door tot de lage straat', () => {
  vorm.computeBoundingBox();
  expect(vorm.boundingBox!.min.y).toBeCloseTo(-VOET_M);
  expect(vorm.boundingBox!.max.y).toBeCloseTo(33);
  for (const { gevels, top } of BOUWDELEN) for (const [van] of gevels) expect(van).toBeLessThan(top);
});

test('wat hoger ligt staat op een lager deel, en steekt nergens buiten de gevel', () => {
  for (const deel of BOUWDELEN) {
    const begin = deel.gevels[0]![0];
    if (begin <= 0) continue;
    const [mx, mz] = midden(deel.rand);
    for (const [x, z] of deel.rand) {
      // Net binnen de hoek, want delen mogen gelijk lopen met de gevel eronder.
      const bij = [x + (mx - x) * 0.04, z + (mz - z) * 0.04] as const;
      const onder = BOUWDELEN.some(({ rand, top }) => Math.abs(top - begin) < 0.01 && ligtIn(bij, rand));
      expect(onder, `${x}, ${z} op ${begin}`).toBe(true);
    }
  }
});

test('elke muur wijst naar buiten en elk vlak is te zien vanaf de kant van zijn normaal', () => {
  const index = vorm.index!;
  const punt = (i: number) => new THREE.Vector3().fromBufferAttribute(plek, index.getX(i));
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [punt(i), punt(i + 1), punt(i + 2)];
    const echt = b.sub(a).cross(c.sub(a)).normalize();
    expect(echt.dot(new THREE.Vector3().fromBufferAttribute(normaal, index.getX(i)))).toBeGreaterThan(0.99);
  }
  const [[ax, az], [bx, bz]] = richtbaar(BOUWDELEN[0]!.rand) as [[number, number], [number, number]];
  const lang = Math.hypot(bx - ax, bz - az);
  expect(ligtIn([(ax + bx) / 2 - (bz - az) / lang, (az + bz) / 2 + (bx - ax) / lang], BOUWDELEN[0]!.rand)).toBe(false);
});

test('een raam is op elke gevel ongeveer even breed', () => {
  const [gevel, cel] = [vorm.getAttribute('gevel'), vorm.getAttribute('cel')];
  for (let i = 0; i < gevel.count; i++) {
    const soort = Object.values(SOORT).find(({ nummer }) => nummer === gevel.getZ(i));
    if (soort) expect(Math.abs(cel.getX(i) / soort.vak - 1)).toBeLessThan(0.25);
  }
});

test('hotel en kantoor vervangen de gewone gebouwen, zijn licht en ruimen zichzelf op', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  for (const nummer of ['0503100000036715', '0503100000036329']) expect(BEKENDE_PANDEN[nummer]?.weg).toBe(true);
  const blokken = maakBlokken({ lampen: { value: 0 }, vrij: { value: 0 } });
  const groep = blokken.verplaats(HOEK)!;
  expect(groep.children).toHaveLength(2);
  expect(vorm.index!.count / 3).toBeLessThan(200);
  const weg = vi.fn();
  groep.traverse((deel) => deel instanceof THREE.Mesh && (deel as THREE.Mesh).geometry.addEventListener('dispose', weg));
  blokken.opruimen();
  expect(weg).toHaveBeenCalledTimes(2);
  expect(blokken.verplaats({ lat: 52.37, lng: 4.9 })).toBeNull();
  vi.restoreAllMocks();
});
