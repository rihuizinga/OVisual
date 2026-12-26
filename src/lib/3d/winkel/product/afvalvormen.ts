import * as THREE from 'three';
import type { Afvalsoort } from '../../wereld/afval/afval';
import { strooi } from './pen';

type Deel = readonly [vorm: THREE.BufferGeometry, kleur: string];

/** Deukt een vorm in: elk punt schuift een beetje, en punten op dezelfde plek schuiven samen. */
function kreukel(vorm: THREE.BufferGeometry, naam: string, diep: number): THREE.BufferGeometry {
  const los = strooi(naam);
  const [plek, verschoven] = [vorm.getAttribute('position'), new Map<string, number[]>()];
  for (let i = 0; i < plek.count; i++) {
    const punt = [plek.getX(i), plek.getY(i), plek.getZ(i)] as const;
    const sleutel = punt.map((waarde) => Math.round(waarde * 1e4)).join();
    const stap = verschoven.get(sleutel) ?? [0, 0, 0].map(() => (los() - 0.5) * diep);
    verschoven.set(sleutel, stap);
    plek.setXYZ(i, punt[0] + stap[0]!, punt[1] + stap[1]!, punt[2] + stap[2]!);
  }
  return vorm;
}

/** Verfrommeld propje: een bol met scherpe plooien erin gedrukt. */
function prop(b: number, h: number, d: number, plooien: number) {
  const vorm = new THREE.IcosahedronGeometry(0.5, 4);
  const plek = vorm.getAttribute('position');
  for (let i = 0; i < plek.count; i++) {
    const [x, y, z] = [plek.getX(i), plek.getY(i), plek.getZ(i)];
    const golf = Math.abs(Math.sin(x * plooien + y * 5 + 1)) + Math.abs(Math.sin(y * plooien - z * 6))
      + Math.abs(Math.sin(z * plooien + x * 4 + 2));
    const deel = 0.62 + golf * 0.16;
    plek.setXYZ(i, x * deel * b, (y * deel + 0.5) * h, z * deel * d);
  }
  return vorm;
}

const rol = (boven: number, onder: number, hoog: number, y = 0) =>
  new THREE.CylinderGeometry(boven, onder, hoog, 12, 3).translate(0, y + hoog / 2, 0);

/** Wat er overblijft, op ware grootte met de onderkant op nul. */
const AFVALVORMEN: Record<Afvalsoort, () => Deel[]> = {
  beker: () => [
    [kreukel(rol(0.041, 0.031, 0.1), 'beker', 0.007), '#f2efe8'],
    [kreukel(rol(0.0405, 0.036, 0.042, 0.032), 'huls', 0.003), '#1f6f5c'],
    [rol(0.044, 0.045, 0.012, 0.098), '#2b2b2e'],
  ],
  blikje: () => [
    [kreukel(rol(0.03, 0.03, 0.075), 'blikje', 0.013), '#c3303a'],
    [rol(0.026, 0.03, 0.006, 0.075), '#c9ced2'],
  ],
  flesje: () => [
    [kreukel(rol(0.031, 0.032, 0.12), 'flesje', 0.012), '#bfdbe4'],
    [rol(0.013, 0.03, 0.04, 0.118), '#bfdbe4'],
    [rol(0.015, 0.015, 0.016, 0.158), '#2f8fd0'],
  ],
  krant: () => [[kreukel(new THREE.BoxGeometry(0.22, 0.045, 0.15, 5, 1, 3).translate(0, 0.022, 0), 'krant', 0.012), '#dedbd0']],
  bonnetje: () => [
    [kreukel(new THREE.PlaneGeometry(0.06, 0.14, 2, 6).translate(0, 0.07, 0), 'bon', 0.003), '#fbfbf7'],
    // De regels, aan beide kanten net voor het papier.
    ...[0.034, 0.02, 0.034, 0.028, 0.034, 0.04].flatMap((breed, i): Deel[] => [0.0021, -0.0021].map((z) =>
      [new THREE.PlaneGeometry(breed, i === 0 ? 0.008 : 0.0035).translate(0, 0.125 - i * 0.017, z), '#4a4f55'])),
  ],
  zakje: () => [[kreukel(prop(0.13, 0.1, 0.09, 8), 'zakje', 0.003), '#c69c67']],
  wikkel: () => [[kreukel(prop(0.12, 0.06, 0.07, 10), 'wikkel', 0.003), '#8a52ad']],
};

/** Eén vorm met de kleuren erin, zodat afval in je hand maar één keer getekend hoeft te worden. */
export function maakAfvalvorm(soort: Afvalsoort): THREE.BufferGeometry {
  const [plekken, kleuren]: [number[], number[]] = [[], []];
  for (const [vorm, naam] of AFVALVORMEN[soort]()) {
    const los = vorm.getIndex() ? vorm.toNonIndexed() : vorm;
    const { r, g, b } = new THREE.Color(naam);
    const plek = los.getAttribute('position');
    for (let i = 0; i < plek.count; i++) {
      plekken.push(plek.getX(i), plek.getY(i), plek.getZ(i));
      kleuren.push(r, g, b);
    }
  }
  const samen = new THREE.BufferGeometry();
  samen.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  samen.setAttribute('color', new THREE.Float32BufferAttribute(kleuren, 3));
  samen.computeVertexNormals();
  return samen;
}
