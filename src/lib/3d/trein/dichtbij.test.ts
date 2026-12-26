import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import { sorteerLangs, toonRond } from './dichtbij';

/** Losse driehoeken op deze plekken langs de trein. */
function driehoeken(plekken: number[]) {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken.flatMap((x) => [x, 0, 0, x + 0.1, 1, 0, x, 1, 1]), 3));
  vorm.setIndex(plekken.flatMap((_, i) => [i * 3, i * 3 + 1, i * 3 + 2]));
  return vorm;
}

const zichtbaar = (vorm: THREE.BufferGeometry) => {
  const { start, count } = vorm.drawRange;
  return Array.from({ length: count / 3 }, (_, i) => vorm.getAttribute('position').getX(vorm.getIndex()!.getX(start + i * 3)));
};

describe('alleen het stuk trein om je heen', () => {
  test('tekent wat dichtbij is en laat de rest weg', () => {
    const vorm = driehoeken([40.5, 3.2, 21, 19.5, 0.2, 60]);
    sorteerLangs(vorm, 61);
    toonRond(vorm, 20, 5);
    expect(zichtbaar(vorm).map((x) => Math.round(x * 10) / 10)).toEqual([19.5, 21]);
    toonRond(vorm, 0, 5);
    expect(zichtbaar(vorm)).toHaveLength(2);
  });

  test('raakt geen driehoek kwijt, ook niet buiten de trein', () => {
    const vorm = driehoeken([-2, 5, 11, 300]);
    sorteerLangs(vorm, 10);
    toonRond(vorm, 5, 100);
    expect(zichtbaar(vorm)).toHaveLength(4);
  });
});
