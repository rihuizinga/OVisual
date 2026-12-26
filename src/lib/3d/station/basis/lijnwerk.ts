import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { verf, type Verf, type Vorm } from './vormen';

type Langs = (u: number) => number;

function maakVorm(plek: number[], index: number[], stijl: Verf): Vorm {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return verf(vorm, stijl);
}

/** Vlakke streep die het spoor volgt, zoals een veiligheidslijn. */
export function lint(us: readonly number[], v: Langs, breed: number, y: number, stijl: Verf): Vorm {
  const [plek, index]: [number[], number[]] = [[], []];
  us.forEach((u, i) => {
    plek.push(v(u) - breed / 2, y, u, v(u) + breed / 2, y, u);
    if (i > 0) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  return maakVorm(plek, index, stijl);
}

/** Balk die het spoor volgt: onderkant en zijkanten, met `dicht` ook de bovenkant. `y` is de onderkant. */
export function balk(
  us: readonly number[],
  v: Langs,
  [breed, hoog]: readonly [number, number],
  y: number,
  stijl: Verf,
  dicht = false,
): Vorm {
  const [plek, index]: [number[], number[]] = [[], []];
  // Elk vlak krijgt eigen hoekpunten, zodat de randen scherp blijven.
  const vlakken: [number, number, number, number][] = [
    [1, 0, -1, 0],
    [-1, 0, -1, 1],
    [1, 1, 1, 0],
  ];
  if (dicht) vlakken.push([-1, 1, 1, 1]);
  for (const [ax, ay, bx, by] of vlakken) {
    const eerste = plek.length / 3;
    us.forEach((u, i) => {
      plek.push(v(u) + (ax * breed) / 2, y + ay * hoog, u, v(u) + (bx * breed) / 2, y + by * hoog, u);
      const k = eerste + i * 2;
      if (i > 0) index.push(k - 2, k - 1, k, k - 1, k + 1, k);
    });
  }
  return maakVorm(plek, index, stijl);
}

/** Lijn van punten met steeds `tussen` meter ertussen. */
export function opLijn(lijn: readonly Punt[], tussen: number): { v: number; u: number; hoek: number; weg: number }[] {
  const uit: { v: number; u: number; hoek: number; weg: number }[] = [];
  let [weg, volgende] = [0, 0];
  for (let i = 1; i < lijn.length; i++) {
    const [[ax, az], [bx, bz]] = [lijn[i - 1]!, lijn[i]!];
    const stuk = Math.hypot(bx - ax, bz - az);
    while (volgende <= weg + stuk + 1e-6) {
      const t = (volgende - weg) / stuk;
      uit.push({ v: ax + (bx - ax) * t, u: az + (bz - az) * t, hoek: Math.atan2(bx - ax, bz - az), weg: volgende });
      volgende += tussen;
    }
    weg += stuk;
  }
  return uit;
}
