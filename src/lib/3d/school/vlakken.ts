import * as THREE from 'three';
import type { Vorm } from '../station/basis/vormen';

export interface Blok {
  plek: readonly [number, number, number];
  maat: readonly [number, number, number];
  ry: number;
  rz: number;
}
/** Eén plat vlak: vier hoeken met hun plek op de tekening, en één normaal. */
export interface Vlak { hoeken: number[]; uv: number[]; normaal: THREE.Vector3; midden: THREE.Vector3 }

/** Per kant: de as van de normaal, welke kant hij op wijst, en de twee assen van het vlak. */
const KANTEN = [[0, 1, 2, 1], [0, -1, 2, 1], [1, 1, 0, 2], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 0, 1]] as const;
/** Smaller dan dit is een rand van een ruit; die zie je niet. */
const DUN_M = 0.07;

/**
 * De zes kanten van een blok. De tekening zit vast aan de wereld, zodat stenen doorlopen van het ene stuk muur in het andere. Bij hout
 * loopt de nerf over de lengte, en een schuin blok krijgt zijn eigen maat mee.
 */
export function kantenVan({ plek, maat, ry, rz }: Blok, soort: string): Vlak[] {
  const draai = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz, 'YXZ'));
  const hart = new THREE.Vector3(...plek);
  const assen = [0, 1, 2].map((i) => new THREE.Vector3().setFromMatrixColumn(draai, i));
  const vrij = rz !== 0 || soort === 'hout' || soort === 'schaduw';
  return KANTEN.flatMap(([n, kant, u, v]) => {
    if (soort === 'glas' && Math.min(maat[u], maat[v]) < DUN_M) return [];
    if (soort === 'schaduw' && (n !== 1 || kant < 0)) return [];
    const normaal = assen[n]!.clone().multiplyScalar(kant);
    const midden = hart.clone().addScaledVector(normaal, maat[n] / 2);
    // Wat op de vloer staat heeft geen onderkant.
    if (normaal.y < -0.99 && midden.y < 0.02) return [];
    const [as1, as2] = [assen[u]!, assen[v]!];
    const klopt = as1.clone().cross(as2).dot(normaal) > 0;
    const rond = klopt ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[-1, -1], [-1, 1], [1, 1], [1, -1]];
    const dwars = vrij && soort === 'hout' && maat[v] > maat[u];
    const [hoeken, uv]: [number[], number[]] = [[], []];
    for (const [i, j] of rond) {
      const p = midden.clone().addScaledVector(as1, i! * maat[u] / 2).addScaledVector(as2, j! * maat[v] / 2);
      hoeken.push(p.x, p.y, p.z);
      if (soort === 'schaduw') uv.push((i! + 1) / 2, (j! + 1) / 2);
      else if (vrij) {
        const [a, b] = [i! * maat[u] / 2 + hart.x * 0.37 + hart.z * 0.61, j! * maat[v] / 2 + hart.y * 0.5 + hart.z * 0.13];
        uv.push(dwars ? b : a, dwars ? a : b);
      } else uv.push(p.dot(as1), v === 1 ? p.y : p.dot(as2));
    }
    return [{ hoeken, uv, normaal, midden }];
  });
}

/** Alles van één stof in één vakje van het gebouw: dat wordt één tekenopdracht, en achter je rug wordt hij overgeslagen. */
export class Bundel {
  private readonly rijen = { position: [] as number[], normal: [] as number[], uv: [] as number[], color: [] as number[],
    stof: [] as number[] };
  private readonly volgorde: number[] = [];

  vlak({ hoeken, uv, normaal }: Vlak, kleur: THREE.Color, stof?: readonly [number, number, number]) {
    const { position, normal, color } = this.rijen;
    const eerste = position.length / 3;
    for (let i = 0; i < 12; i += 3) {
      position.push(hoeken[i]!, hoeken[i + 1]!, hoeken[i + 2]!);
      normal.push(normaal.x, normaal.y, normaal.z);
      color.push(kleur.r, kleur.g, kleur.b);
      if (stof) this.rijen.stof.push(...stof);
    }
    for (const getal of uv) this.rijen.uv.push(getal);
    this.volgorde.push(eerste, eerste + 1, eerste + 2, eerste, eerste + 2, eerste + 3);
  }

  /** Een vorm uit de set van het station, op zijn plek gezet. */
  vorm(vorm: Vorm, [x, y, z]: readonly [number, number, number], ry: number) {
    const { position, normal, color, stof, uv } = this.rijen;
    const eerste = position.length / 3;
    const [c, s] = [Math.cos(ry), Math.sin(ry)];
    const [p, n, k, t] = ['position', 'normal', 'color', 'stof'].map((naam) => vorm.getAttribute(naam).array) as [Float32Array,
      Float32Array, Float32Array, Float32Array];
    for (let i = 0; i < p.length; i += 3) {
      position.push(x + p[i]! * c + p[i + 2]! * s, y + p[i + 1]!, z - p[i]! * s + p[i + 2]! * c);
      normal.push(n[i]! * c + n[i + 2]! * s, n[i + 1]!, -n[i]! * s + n[i + 2]! * c);
      color.push(k[i]!, k[i + 1]!, k[i + 2]!);
      stof.push(t[i]!, t[i + 1]!, t[i + 2]!);
      uv.push(0, 0);
    }
    for (const i of vorm.index!.array) this.volgorde.push(eerste + i);
  }

  bouw(): THREE.BufferGeometry {
    const vorm = new THREE.BufferGeometry();
    for (const [naam, rij] of Object.entries(this.rijen)) {
      if (rij.length) vorm.setAttribute(naam, new THREE.Float32BufferAttribute(rij, naam === 'uv' ? 2 : 3));
    }
    return vorm.setIndex(this.volgorde);
  }
}
