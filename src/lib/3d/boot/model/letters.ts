import * as THREE from 'three';
import { tekenvel } from '../../station/basis/tekenvel';
import { boegrand, HALF } from './maten';
import { boeghoogte, naarBuiten } from './romp';

const VEL = { breed: 1024, hoog: 192 } as const;
/** De naam staat op de bovenste helft van het vel, het nummer eronder; `v` telt van onderen. */
const NAAM = { hoog: 0.21, lang: 1.75, begin: 0.42, u: [0, 1], v: [1 / 3, 1] } as const;
const NUMMER = { hoog: 0.2, lang: 1.3, z: -0.7, u: [0, 0.4], v: [0, 1 / 3] } as const;

type Hoek = readonly [x: number, y: number, z: number, u: number, v: number];

function tekenLetters(stift: CanvasRenderingContext2D) {
  stift.textBaseline = 'middle';
  stift.fillStyle = '#1d4a80';
  const letter = (hoog: number) => `700 ${hoog}px "Arial Narrow", Arial, sans-serif`;
  const delen = [['HUGO ', 118], ['DE ', 78], ['GROOT', 118]] as const;
  const breed = delen.reduce((som, [tekst, hoog]) => {
    stift.font = letter(hoog);
    return som + stift.measureText(tekst).width;
  }, 0);
  stift.save();
  stift.scale(1000 / breed, 1);
  let x = (12 * breed) / 1000;
  for (const [tekst, hoog] of delen) {
    stift.font = letter(hoog);
    stift.fillText(tekst, x, 68);
    x += stift.measureText(tekst).width;
  }
  stift.restore();
  stift.fillStyle = '#e9e9e4';
  stift.font = letter(62);
  stift.fillText('02319265', 8, 162, 392);
}

/** De naam volgt de ronding van de boeg. Aan bakboord begint hij bij de punt, aan stuurboord eindigt hij daar. */
function naamband(kant: 1 | -1): Hoek[][] {
  const punten = boegrand(-3.2).filter(([x]) => x >= 0).reverse();
  const lijn = new THREE.CatmullRomCurve3(punten.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const lengte = lijn.getLength();
  const stap = 24;
  const kolommen = Array.from({ length: stap + 1 }, (_, i) => {
    const plek = lijn.getPointAt((NAAM.begin + (i / stap) * NAAM.lang) / lengte);
    const u = kant === 1 ? 1 - i / stap : i / stap;
    const midden = 0.665 - Math.max(0, 0.86 - boeghoogte(plek.z)) / 2;
    return [[-1, NAAM.v[0]], [1, NAAM.v[1]]].map(([op, v]): Hoek => {
      const y = midden + (op! * NAAM.hoog) / 2;
      // De boeg helt iets naar buiten: hoe hoger, hoe verder.
      const [x, z] = naarBuiten([plek.x, plek.z], 0.014 + 0.03 * ((y - 0.42) / Math.max(0.1, boeghoogte(plek.z) - 0.42)));
      return [kant * x, y, z, u, v!];
    });
  });
  return kolommen.slice(1).map((kolom, i) => [...kolommen[i]!, ...kolom]);
}

/** Het nummer op de blauwe zijkant, iets schuin omdat de romp naar onderen smaller wordt. */
function nummerband(kant: 1 | -1): Hoek[] {
  const { hoog, lang, z, u, v } = NUMMER;
  return [-1, 1].flatMap((opzij) => [0, 1].map((op): Hoek => {
    const y = 0.13 + op * hoog;
    const x = HALF * (0.95 + (y / 0.3) * 0.04) + 0.008;
    return [kant * x, y, z + (opzij * lang) / 2, u[opzij === -kant ? 1 : 0], v[op as 0 | 1]];
  }));
}

function vlakkenVorm(vlakken: readonly (readonly Hoek[])[]): THREE.BufferGeometry {
  const vorm = new THREE.BufferGeometry();
  const alle = vlakken.flat();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(alle.flatMap(([x, y, z]) => [x, y, z]), 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(alle.flatMap(([, , , u, v]) => [u, v]), 2));
  vorm.setIndex(vlakken.flatMap((_, i) => [0, 1, 2, 1, 3, 2].map((hoek) => i * 4 + hoek)));
  vorm.computeVertexNormals();
  return vorm;
}

export const bouwLetters = () =>
  vlakkenVorm(([1, -1] as const).flatMap((kant) => [...naamband(kant), nummerband(kant)]));

export function maakLetterstof() {
  const map = new THREE.CanvasTexture(tekenvel(VEL.breed, VEL.hoog, tekenLetters));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.4, side: THREE.DoubleSide });
}
