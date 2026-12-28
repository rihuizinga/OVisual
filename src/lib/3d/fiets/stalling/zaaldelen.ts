import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis, Stand } from '../../wereld/typen';
import type { Bouwsel } from '../vorm/bouwsel';
import type { Bord } from './borden';
import { wandvlak, type Zijde } from './omtrek';
import { REK_DIEP_M, rechthoek, type Blok, type Opstelling } from './opstelling';
import { legTeken } from './pictogram';
import { WAND } from './schil';
import { plaatvak, ZAALVAKKEN } from './zaalborden';

export interface Stapbord extends Stand {
  soort: 'stap' | 'dagen';
}

/** Aan elk eind van een deel van een rij hangt een bordje met de naam, leesbaar vanaf het pad. */
export const deelborden = (blokken: readonly Blok[], hoog: number) => blokken.flatMap(({ van, tot, z }, i): Bord[] => (
  [[van - 0.1, -90], [tot + 0.1, 90]] as const).map(([x, draai]) => ({ vak: plaatvak(i), plek: [x, hoog - 0.5, z], breed: 0.62, draai })));

/** Borden op een voet, met hun gezicht naar wie eraan komt. */
export function zetStapborden(b: Bouwsel, stapborden: readonly Stapbord[]) {
  const borden = stapborden.map(({ x, z, hoek, soort }): Bord => {
    const plaat = new THREE.BoxGeometry(0.72, 0.98, 0.04).translate(0, 0.62, 0);
    const voet = new THREE.BoxGeometry(0.74, 0.1, 0.34).translate(0, 0.05, 0);
    b.vorm(plaat.rotateY(-hoek).translate(x, 0, z), 'staal');
    b.vorm(voet.rotateY(-hoek).translate(x, 0, z), 'kunststof');
    const plek = [x - Math.sin(hoek) * 0.024, 0.62, z + Math.cos(hoek) * 0.024] as const;
    return { vak: ZAALVAKKEN[soort], plek, breed: 0.66, draai: (-hoek * 180) / Math.PI };
  });
  const hindernissen = stapborden.map(({ x, z }): Hindernis => (
    { vlak: rechthoek(x - 0.35, z - 0.35, x + 0.35, z + 0.35), van: 0, tot: 1.1 }));
  return { hindernissen, borden };
}

/** De schuine kop van een rij: breed onderaan, smal onder de bovenste laag. */
const KOP: readonly Punt[] = [[-0.48, 0.08], [0.48, 0.08], [0.17, 1.28], [-0.17, 1.28]];

/** Op elke kop van een rij staat dat je fiets in een rek hoort. Twee rekken rug aan rug delen één kop. */
export function zetRekborden(b: Bouwsel, { rekken }: Opstelling): Bord[] {
  const koppen = new Map<string, { x: number; z: number; kant: 1 | -1 }>();
  for (const { van, tot, voor, achter } of rekken) for (const [x, kant] of [[van - 0.06, -1], [tot + 0.06, 1]] as const) {
    const z = voor + Math.sign(achter - voor) * REK_DIEP_M;
    koppen.set([x, z, kant].map((getal) => getal.toFixed(2)).join(' '), { x, z, kant });
  }
  return [...koppen.values()].map(({ x, z, kant }) => {
    const omtrek = new THREE.Shape(KOP.map(([breed, y]) => new THREE.Vector2(breed, y)));
    const vorm = new THREE.ExtrudeGeometry(omtrek, { depth: 0.04, bevelEnabled: false });
    b.vorm(vorm.translate(0, 0, -0.02).rotateY(Math.PI / 2).translate(x, 0, z), 'staal');
    b.doos([x, 0.07, -z], [0.07, 0.08, 2.5], 'staal');
    return { vak: ZAALVAKKEN.rekken, plek: [x + kant * 0.026, 0.47, z], breed: 0.46, draai: kant * 90 };
  });
}

/** Blauwe stip met een voetganger waar een gang begint: hier loop je. */
export function legVoetgangers(b: Bouwsel, blokken: readonly Blok[]) {
  for (const { van, tot, z } of blokken) for (const [x, op] of [[van + 0.7, 1], [tot - 0.7, -1]] as const) {
    b.vorm(new THREE.CircleGeometry(0.42, 24).rotateX(-Math.PI / 2).translate(x, 0.005, z), 'blauw');
    legTeken(b, 'loper', { x, z, op: [op, 0], maat: 0.5, y: 0.009 }, 'wit');
  }
}

/** Een ribbe van staalplaat zoals bij een container: hoe ver langs de wand, en hoeveel hij uitsteekt. */
const RIBBE: readonly Punt[] = [[0, 0], [0.09, 0], [0.12, 0.06], [0.25, 0.06], [0.28, 0], [0.32, 0]];
const RIBBE_M = RIBBE.at(-1)![0];

/** Wand van geribbelde staalplaat, met een smalle lijst onder en boven. */
export function bouwGolfplaat(b: Bouwsel, zijde: Zijde, hoog: number): Hindernis {
  const { van, tot } = zijde;
  const [dx, dz] = [tot[0] - van[0], tot[1] - van[1]];
  const [lang, hoek] = [Math.hypot(dx, dz), -Math.atan2(dz, dx)];
  const zet = (vorm: THREE.BufferGeometry, deel: number) => vorm.rotateY(hoek).translate(van[0] + dx * deel, 0, van[1] + dz * deel);
  const omtrek = new THREE.Shape();
  const aantal = Math.max(1, Math.round(lang / RIBBE_M));
  const rek = lang / (aantal * RIBBE_M);
  omtrek.moveTo(0, -0.03);
  for (let i = 0; i < aantal; i++) for (const [ver, uit] of RIBBE.slice(i ? 1 : 0)) omtrek.lineTo((i * RIBBE_M + ver) * rek, uit);
  omtrek.lineTo(lang, -0.03);
  // Een getekende omtrek ligt plat; gekanteld staat hij rechtop, met de ribben naar de kant waar je loopt.
  const plaat = new THREE.ExtrudeGeometry(omtrek, { depth: hoog, bevelEnabled: false }).rotateX(Math.PI / 2);
  b.vorm(zet(plaat.translate(0, hoog, 0), 0), 'golfplaat');
  for (const y of [0.04, hoog - 0.04]) b.vorm(zet(new THREE.BoxGeometry(lang, 0.08, 0.12).translate(0, y, 0), 0.5), 'staal');
  return wandvlak(zijde, WAND, hoog);
}
