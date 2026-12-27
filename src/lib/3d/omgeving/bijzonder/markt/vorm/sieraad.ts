import * as THREE from 'three';
import type { Metselaar } from './metselaar';
import type { Punt2, Verf } from './typen';
import { plaat } from './vormen';

/** Omtrek met de hoeken tegen de klok in, hoe hij ook getekend is. */
export function tegenDeKlok(omtrek: readonly Punt2[]): Punt2[] {
  const oppervlak = omtrek.reduce((som, [ax, ay], i) => {
    const [bx, by] = omtrek[(i + 1) % omtrek.length]!;
    return som + ax * by - bx * ay;
  }, 0);
  return oppervlak > 0 ? [...omtrek] : [...omtrek].reverse();
}

/** Strook van vaste breedte langs een lijn; een positieve `breed` ligt rechts van de looprichting. */
export function strook(lijn: readonly Punt2[], breed: number | ((deel: number) => number)): Punt2[] {
  const maat = typeof breed === 'number' ? () => breed : breed;
  const naast = lijn.map(([x, y], i): Punt2 => {
    const [[ax, ay], [bx, by]] = [lijn[Math.max(0, i - 1)]!, lijn[Math.min(lijn.length - 1, i + 1)]!];
    const [dx, dy] = [bx - ax, by - ay];
    const uit = maat(i / (lijn.length - 1)) / (Math.hypot(dx, dy) || 1);
    return [x + dy * uit, y - dx * uit];
  });
  return tegenDeKlok([...lijn, ...naast.reverse()]);
}

/** Lijst om een raam of deur: langs de zijkanten en de boog, niet onderlangs. */
export const omlijsting = (omtrek: readonly Punt2[], breed: number) => strook([...omtrek.slice(1), omtrek[0]!], breed);

/** Krul zoals op een renaissancegevel. `kant` 1 rolt naar rechts op, -1 naar links. */
export function krul(m: Metselaar, x: number, y: number, straal: number, kant: number, verf: Verf) {
  const lijn = Array.from({ length: 15 }, (_, i): Punt2 => {
    const h = (i / 14) * 3 * Math.PI;
    const r = straal * (1 - 0.82 * (i / 14));
    return [x + kant * r * Math.cos(h), y + r * Math.sin(h)];
  });
  plaat(m, strook(lijn, (deel) => -kant * straal * 0.2 * (1 - 0.6 * deel)), 0, 0.14, verf);
}

/** Schelp met ribben, met het scharnier onderaan in het midden. */
export function schelp(m: Metselaar, straal: number, diep: number, verf: Verf, ribben = 9) {
  const punt = (deel: number, ver: number, z: number) => {
    const h = Math.PI * deel;
    return [Math.cos(h) * ver, Math.sin(h) * ver, z] as const;
  };
  for (let i = 0; i < ribben; i++) {
    const [a, rug, b] = [punt(i / ribben, straal, 0), punt((i + 0.5) / ribben, straal * 1.08, diep), punt((i + 1) / ribben, straal, 0)];
    m.vlak([[0, 0, 0], a, rug], verf);
    m.vlak([[0, 0, 0], rug, b], verf);
    m.vlak([a, b, rug], verf);
  }
}

const SCHILD: readonly Punt2[] = [[0, 0], [0.36, 0.22], [0.5, 0.55], [0.5, 1.2], [-0.5, 1.2], [-0.5, 0.55], [-0.36, 0.22]];
/** Klimmende leeuw die naar links kijkt, in dezelfde maat als het schild. */
const LEEUW: readonly Punt2[] = [
  [-0.1, 1.16], [0.05, 1.12], [0.14, 0.98], [0.12, 0.84], [0.2, 0.66], [0.24, 0.5], [0.34, 0.46], [0.42, 0.6], [0.34, 0.8], [0.3, 0.98],
  [0.4, 1.12], [0.48, 1], [0.42, 0.84], [0.5, 0.62], [0.4, 0.38], [0.27, 0.36], [0.3, 0.2], [0.24, 0.06], [0.36, 0], [0.08, 0],
  [0.12, 0.2], [0.06, 0.32], [-0.06, 0.28], [-0.16, 0.12], [-0.14, 0.04], [-0.32, 0.06], [-0.26, 0.2], [-0.16, 0.42], [-0.1, 0.55],
  [-0.3, 0.46], [-0.42, 0.5], [-0.4, 0.6], [-0.2, 0.7], [-0.4, 0.82], [-0.46, 0.94], [-0.36, 0.98], [-0.18, 0.86], [-0.26, 0.96],
  [-0.3, 1.04], [-0.22, 1.12],
];
const KROON: readonly Punt2[] = [
  [-0.42, 0], [0.42, 0], [0.52, 0.34], [0.26, 0.18], [0, 0.42], [-0.26, 0.18], [-0.52, 0.34],
];
const maat = (omtrek: readonly Punt2[], breed: number, hoog = breed, y = 0) =>
  tegenDeKlok(omtrek.map(([px, py]): Punt2 => [px * breed, y + py * hoog]));

/** Wapenschild met een kroon, en als er een kleur voor is een klimmende leeuw. */
export function wapen(m: Metselaar, breed: number, veld: Verf, rand: Verf, leeuw?: Verf) {
  plaat(m, maat(SCHILD, breed * 1.16, breed * 1.12, -breed * 0.07), 0, 0.07, rand);
  plaat(m, maat(SCHILD, breed), 0.07, 0.1, veld);
  if (leeuw) plaat(m, maat(LEEUW, breed * 0.78, breed * 0.82, breed * 0.16), 0.1, 0.15, leeuw);
  plaat(m, maat(KROON, breed, breed, breed * 1.29), 0, 0.12, rand);
}

/** Ronde staaf tussen twee punten, voor armen, zwaarden en speren. */
export function staaf(m: Metselaar, van: THREE.Vector3Tuple, tot: THREE.Vector3Tuple, dik: number, eind: number, verf: Verf, zijden = 6) {
  const begin = new THREE.Vector3(...van);
  const richting = new THREE.Vector3(...tot).sub(begin);
  const recht = richting.length();
  // De ronde kapjes steken over de punten heen, zodat een elleboog dicht is.
  const lang = recht + (dik + eind) * 0.8;
  richting.divideScalar(recht);
  begin.addScaledVector(richting, -dik * 0.8);
  const draai = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), richting);
  const matrix = new THREE.Matrix4().compose(begin, draai, new THREE.Vector3(1, 1, 1));
  const [voet, kop]: Punt2[][] = [
    [[0.001, 0], [dik * 0.8, dik * 0.3], [dik, dik * 0.9]],
    [[eind, lang - eind * 0.9], [eind * 0.8, lang - eind * 0.3], [0.001, lang]],
  ];
  m.in(matrix, () => m.rond([...voet!, ...kop!], zijden, verf));
}

/** Vijfpuntige ster die je van twee kanten ziet. */
export function schijfster(m: Metselaar, straal: number, verf: Verf) {
  const omtrek = Array.from({ length: 10 }, (_, i): Punt2 => {
    const [h, r] = [(i * Math.PI) / 5, i % 2 ? straal * 0.42 : straal];
    return [Math.sin(h) * r, straal * 0.8 + Math.cos(h) * r];
  });
  plaat(m, tegenDeKlok(omtrek), -0.05, 0.05, verf, true);
}
