import * as THREE from 'three';
import type { Metselaar } from './metselaar';
import type { Gat, Plek3, Punt2, Verf } from './typen';

/** Zet iets neer op een plek, gedraaid in graden om de staande as (0 kijkt naar het plein, 90 naar rechts). */
export const opPlek = (x: number, y: number, z: number, graden = 0) =>
  new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(graden)).setPosition(x, y, z);

export const rechthoek = (x: number, y: number, breed: number, hoog: number): Punt2[] => [
  [x - breed / 2, y], [x + breed / 2, y], [x + breed / 2, y + hoog], [x - breed / 2, y + hoog],
];

/** Raam of deur met een ronde of spitse boog; `hoog` is tot de top. */
export function boog(x: number, y: number, breed: number, hoog: number, spits: boolean, stappen = 5): Punt2[] {
  const half = breed / 2;
  const straal = spits ? breed : half;
  const [stijg, einde] = spits ? [breed * Math.sqrt(0.75), Math.PI / 3] : [half, Math.PI / 2];
  const kapitelen = y + hoog - stijg;
  const rechts = Array.from({ length: stappen + 1 }, (_, i): Punt2 => {
    const h = (einde * i) / stappen;
    return [x + half - straal + straal * Math.cos(h), kapitelen + straal * Math.sin(h)];
  });
  const links = rechts.slice(0, -1).reverse().map(([px, py]): Punt2 => [2 * x - px, py]);
  return [[x - half, y], [x + half, y], ...rechts, ...links];
}

const naarVector = (omtrek: readonly Punt2[]) => omtrek.map(([x, y]) => new THREE.Vector2(x, y));

/** Vlakke muur op z = 0 met echte openingen erin: je ziet de zijkanten, en daarachter glas of een deur. */
export function wand(m: Metselaar, omtrek: readonly Punt2[], gaten: readonly Gat[], verf: Verf) {
  // Binnenranden moeten andersom lopen dan de buitenrand.
  const binnen = gaten.map((gat) => [...gat.omtrek].reverse());
  const driehoeken = THREE.ShapeUtils.triangulateShape(naarVector(omtrek), binnen.map(naarVector));
  const punten = [omtrek, ...binnen].flat().map(([x, y]): Plek3 => [x, y, 0]);
  m.vlak(punten, verf, driehoeken);
  for (const { omtrek: rand, diep, vulling, dag = verf } of gaten) {
    rand.forEach(([ax, ay], i) => {
      const [bx, by] = rand[(i + 1) % rand.length]!;
      if (Math.hypot(bx - ax, by - ay) > 1e-6) m.vlak([[ax, ay, 0], [bx, by, 0], [bx, by, -diep], [ax, ay, -diep]], dag);
    });
    const midden = (rand[0]![0] + rand[1]![0]) / 2;
    m.vlak(rand.map(([x, y]): Plek3 => [x, y, -diep]), vulling, undefined, [midden, rand[0]![1], 0]);
  }
}

/**
 * Plaat met een vrije omtrek, van `achter` tot `voor`. De achterkant laten we weg als niemand hem ziet; zonder dikte
 * blijft alleen de voorkant over.
 */
export function plaat(m: Metselaar, omtrek: readonly Punt2[], achter: number, voor: number, verf: Verf, rug = false) {
  const driehoeken = THREE.ShapeUtils.triangulateShape(naarVector(omtrek), []);
  m.vlak(omtrek.map(([x, y]): Plek3 => [x, y, voor]), verf, driehoeken);
  if (achter === voor) return;
  if (rug) m.vlak(omtrek.map(([x, y]): Plek3 => [x, y, achter]), verf, driehoeken.map((hoeken) => [...hoeken].reverse()));
  omtrek.forEach(([ax, ay], i) => {
    const [bx, by] = omtrek[(i + 1) % omtrek.length]!;
    if (Math.hypot(bx - ax, by - ay) > 1e-6) m.vlak([[ax, ay, voor], [ax, ay, achter], [bx, by, achter], [bx, by, voor]], verf);
  });
}

/**
 * Staand blok zonder bodem, van hoek tot hoek. Met `dek` null ook zonder bovenkant, voor wat onder een leuning verdwijnt.
 * Begint het op z = 0, dan staat het tegen een muur en laten we de achterkant weg.
 */
export function blok(m: Metselaar, [x0, y0, z0]: Plek3, [x1, y1, z1]: Plek3, verf: Verf, dek: Verf | null = verf) {
  zuil(m, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y0, y1, verf, { dek, rug: z0 !== 0 });
}

/** Blok waarvan je de achterkant nooit ziet, zoals een lijst op een muur. */
export function opMuur(m: Metselaar, [x0, y0, z0]: Plek3, [x1, y1, z1]: Plek3, verf: Verf) {
  zuil(m, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y0, y1, verf, { rug: false });
}

/** Rechtop staand plaatje dat je van voren ziet: van ver genoeg voor een spijl. */
export const plaatje = (m: Metselaar, x: number, half: number, van: number, tot: number, z: number, verf: Verf) =>
  m.vlak([[x - half, van, z], [x + half, van, z], [x + half, tot, z], [x - half, tot, z]], verf);

interface Zuilopties {
  /** Maat van de bovenkant ten opzichte van de onderkant. */
  krimp?: number;
  /** Waar de zuil naartoe krimpt. */
  as?: Punt2;
  dek?: Verf | null;
  /** De derde zijde; bij een blok is dat de achterkant. */
  rug?: boolean;
}

/** Muren rondom een grondvorm `[x, z]`, tegen de klok in gezien van boven. Met `krimp` 0 wordt het een spits. */
export function zuil(
  m: Metselaar, grond: readonly Punt2[], van: number, tot: number, verf: Verf,
  { krimp = 1, as = [0, 0], dek = verf, rug = true }: Zuilopties = {},
) {
  const boven = grond.map(([x, z]): Plek3 => [as[0] + (x - as[0]) * krimp, tot, as[1] + (z - as[1]) * krimp]);
  grond.forEach(([ax, az], i) => {
    if (i === 2 && !rug) return;
    const j = (i + 1) % grond.length;
    const [bx, bz] = grond[j]!;
    const zijde: Plek3[] = [[ax, van, az], [bx, van, bz], boven[j]!];
    if (krimp > 0) zijde.push(boven[i]!);
    m.vlak(zijde, verf);
  });
  if (dek && krimp > 0) m.vlak(boven, dek);
}

/** Regelmatige veelhoek; `half` is de afstand van het midden tot een zijde. Bij 4 en 8 zijden kijkt er één naar het plein. */
export function veelhoek(zijden: number, half: number, x = 0, z = 0): Punt2[] {
  const straal = half / Math.cos(Math.PI / zijden);
  return Array.from({ length: zijden }, (_, i) => {
    const h = ((i - 0.5) * 2 * Math.PI) / zijden;
    return [x + Math.sin(h) * straal, z + Math.cos(h) * straal];
  });
}

/** Ronde plaat voor een klok; de tekening erop rekent van min tot plus één, hoe groot hij ook is. */
export function schijf(m: Metselaar, straal: number, verf: Verf, stappen = 24) {
  const rand = Array.from({ length: stappen }, (_, i): Plek3 => {
    const h = (i / stappen) * 2 * Math.PI;
    return [Math.cos(h), Math.sin(h), 0];
  });
  m.in(new THREE.Matrix4().makeScale(straal, straal, 1), () => m.vlak(rand, verf));
}
