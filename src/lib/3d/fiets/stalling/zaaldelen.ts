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

/** Wand van staande banen groen glas, waar daglicht doorheen valt. */
export function bouwProfielglas(b: Bouwsel, zijde: Zijde, hoog: number): Hindernis {
  const { van, tot } = zijde;
  const [dx, dz] = [tot[0] - van[0], tot[1] - van[1]];
  const [lang, hoek] = [Math.hypot(dx, dz), -Math.atan2(dz, dx)];
  const banen = Math.max(1, Math.round(lang / 0.5));
  const zet = (vorm: THREE.BufferGeometry, deel: number) => vorm.rotateY(hoek).translate(van[0] + dx * deel, 0, van[1] + dz * deel);
  for (let i = 0; i < banen; i++) {
    const deel = (i + 0.5) / banen;
    b.vorm(zet(new THREE.BoxGeometry(lang / banen - 0.03, hoog - 0.24, 0.07).translate(0, hoog / 2, 0), deel), 'glasgroen');
  }
  b.vorm(zet(new THREE.BoxGeometry(lang, hoog - 0.2, 0.03).translate(0, hoog / 2, 0), 0.5), 'staal');
  for (const y of [0.06, hoog - 0.06]) b.vorm(zet(new THREE.BoxGeometry(lang, 0.12, 0.12).translate(0, y, 0), 0.5), 'staal');
  return wandvlak(zijde, WAND, hoog);
}
