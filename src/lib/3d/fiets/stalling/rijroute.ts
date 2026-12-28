import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis } from '../../wereld/typen';
import type { Bouwsel, Stof } from '../vorm/bouwsel';
import { linksom } from './omtrek';
import { rechthoek } from './opstelling';
import { legPictogrammen } from './pictogram';

/** De gekleurde route waar je fietst, met erboven een verlaagd plafond in dezelfde vorm en verlichte kolommen. Naar foto's. */
export interface Rijroute {
  /** Linksom, met genoeg punten voor een vloeiende rand. */
  rand: Punt[];
  kolommen: readonly Punt[];
  /** Zebra: de rechthoeken van de strepen. */
  zebra: readonly (readonly [Punt, Punt])[];
  /** Mat voor de deur aan het eind van de zebra. */
  mat?: readonly Punt[];
  /** Lichte vloer waar je ook mag fietsen, van de route naar de uitgangen. */
  door: readonly Punt[][];
}

/** De smalle streep op de lichte vloer, buiten de route. */
const STREEP_M = [1.15, 1.37] as const;
/** Zo ver steekt de gekleurde plafondrand buiten en binnen de route, en zo diep hangt hij. */
const RAND_M = { buiten: 0.5, binnen: -0.45, diep: 0.4, terug: 0.25 };
const LED_M = [-0.05, 0.03] as const;
const KOLOM_M = 0.55;
/** Straal en hoogte van een kolom, van onder tot de rand van de paddenstoel. */
const PROFIEL: readonly Punt[] = [
  [KOLOM_M, 0], [KOLOM_M, 1.6], [0.6, 1.95], [0.74, 2.28], [1, 2.56], [1.32, 2.73], [1.6, 2.8], [1.62, 2.9],
];
const LIJNEN = 8;

/** Schuift een rand naar buiten (positief) of naar binnen. */
export function verschuif(rand: readonly Punt[], m: number): Punt[] {
  return rand.map(([x, z], i) => {
    const [a, b] = [rand[(i + rand.length - 1) % rand.length]!, rand[(i + 1) % rand.length]!];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const lang = Math.hypot(dx, dz) || 1;
    return [x + (dz / lang) * m, z - (dx / lang) * m];
  });
}

type Lijn = readonly THREE.Vector3[];
const opHoogte = (rand: readonly Punt[], y: number): Lijn => rand.map(([x, z]) => new THREE.Vector3(x, y, z));

/** Strook tussen twee lijnen met evenveel punten. */
function strook(b: Bouwsel, een: Lijn, ander: Lijn, stof: Stof, rond = true) {
  const plekken: number[] = [];
  for (let i = 0; i < een.length - (rond ? 0 : 1); i++) {
    const j = (i + 1) % een.length;
    for (const punt of [een[i]!, een[j]!, ander[j]!, een[i]!, ander[j]!, ander[i]!]) plekken.push(...punt.toArray());
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.computeVertexNormals();
  b.vorm(vorm, stof);
}

/** Vlak met een eigen omtrek, van boven of van onder te zien. */
export function vlakte(b: Bouwsel, omtrek: readonly Punt[], y: number, stof: Stof, onder = false) {
  const vorm = new THREE.ShapeGeometry(new THREE.Shape(omtrek.map(([x, z]) => new THREE.Vector2(x, onder ? z : -z))));
  b.vorm(vorm.rotateX(onder ? Math.PI / 2 : -Math.PI / 2).translate(0, y, 0), stof);
}

function hangPlafond(b: Bouwsel, rand: readonly Punt[], hoog: number) {
  const laag = hoog - RAND_M.diep;
  const [buiten, binnen] = [verschuif(rand, RAND_M.buiten), verschuif(rand, RAND_M.binnen)];
  strook(b, opHoogte(buiten, hoog), opHoogte(buiten, laag), 'oranje');
  strook(b, opHoogte(buiten, laag), opHoogte(binnen, laag), 'oranje');
  strook(b, opHoogte(binnen, laag), opHoogte(binnen, hoog - RAND_M.terug), 'led');
  strook(b, opHoogte(verschuif(rand, LED_M[0]), laag - 0.006), opHoogte(verschuif(rand, LED_M[1]), laag - 0.006), 'led');
  vlakte(b, binnen, hoog - RAND_M.terug, 'creme', true);
}

function zetKolom(b: Bouwsel, [x, z]: Punt): Hindernis {
  b.vorm(new THREE.LatheGeometry(PROFIEL.map(([straal, y]) => new THREE.Vector2(straal, y)), 32).translate(x, 0, z), 'oranje');
  b.buis([x, 0, -z], [x, 0.13, -z], KOLOM_M + 0.015, 'chroom', 32);
  const top = PROFIEL.at(-1)!;
  b.vorm(new THREE.CylinderGeometry(top[0] + 0.01, top[0] + 0.01, 0.04, 32, 1, true).translate(x, top[1], z), 'led');
  for (let i = 0; i < LIJNEN; i++) {
    const hoek = (i * Math.PI * 2) / LIJNEN;
    const lijn = (kant: number) => PROFIEL.slice(1).map(([straal, y], k) => {
      // De lijnen lopen naar boven iets breder uit.
      const draai = hoek + (kant * (0.045 + k * 0.012)) / straal;
      return new THREE.Vector3(x + Math.sin(draai) * (straal + 0.012), y - 0.012, z + Math.cos(draai) * (straal + 0.012));
    });
    strook(b, lijn(-1), lijn(1), 'led', false);
  }
  return { vlak: rechthoek(x - KOLOM_M, z - KOLOM_M, x + KOLOM_M, z + KOLOM_M), van: 0, tot: 3 };
}

export function bouwRijroute(b: Bouwsel, { rand, kolommen, zebra, mat }: Rijroute, hoog: number): Hindernis[] {
  vlakte(b, rand, 0.004, 'oranje');
  strook(b, opHoogte(verschuif(rand, STREEP_M[1]), 0.004), opHoogte(verschuif(rand, STREEP_M[0]), 0.004), 'oranje');
  for (const [[x1, z1], [x2, z2]] of zebra) {
    b.doos([(x1 + x2) / 2, 0.007, -(z1 + z2) / 2], [Math.abs(x2 - x1), 0.004, Math.abs(z2 - z1)], 'wit');
  }
  if (mat) vlakte(b, linksom(mat), 0.009, 'rubber');
  legPictogrammen(b, verschuif(rand, (STREEP_M[0] + STREEP_M[1]) / 4));
  hangPlafond(b, rand, hoog);
  return kolommen.map((plek) => zetKolom(b, plek));
}
