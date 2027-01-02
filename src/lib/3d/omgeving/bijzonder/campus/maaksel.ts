import * as THREE from 'three';
import type { Vorm } from '../../../station/basis/vormen';
import type { Punt } from '../../../spoor/spoorpad';

export type Plek3 = readonly [x: number, y: number, z: number];
export type Sport = 'hockey' | 'voetbal' | 'rugby' | 'tennis' | 'strand' | 'korfbal' | 'honkbal';

/** Wat de grafische kaart op een vlak tekent. `effen` is alleen de kleur. */
export const SOORT = {
  effen: 0, ewi: 1, sw2: 2, glas: 3, gras: 4, klok: 5, kalksteen: 6, graniet: 7, rookglas: 8, metaal: 9,
  hockey: 10, voetbal: 11, rugby: 12, tennis: 13, strand: 14, korfbal: 15, honkbal: 16,
  boeken: 20, planken: 21, gietvloer: 22, tapijt: 23, plafond: 24, pui: 25, kantoor: 26, kleed: 27,
  beton: 28, eiken: 29, staal: 30, lichtband: 31, daklicht: 32, kap: 33, kegelhuid: 34, stof: 35,
} as const satisfies Record<Sport, number> & Record<string, number>;

export interface Verf {
  kleur: string;
  soort?: keyof typeof SOORT;
  /** Hoeveel licht er 's avonds op schijnt, 0 tot 1. */
  gloed?: number;
}

/** Verzamelt vlakken in één vorm. Hoeken gaan tegen de klok in, gezien vanaf buiten. */
export class Maaksel {
  private readonly rijen = { position: [], normal: [], color: [], vak: [], verf: [] } as Record<string, number[]>;
  private readonly volgorde: number[] = [];

  private punt(plek: Plek3, normaal: Plek3, { kleur, soort = 'effen', gloed = 0 }: Verf, vak: readonly number[]) {
    this.rijen.position!.push(...plek);
    this.rijen.normal!.push(...normaal);
    this.rijen.color!.push(...new THREE.Color(kleur).toArray());
    this.rijen.vak!.push(...vak);
    this.rijen.verf!.push(SOORT[soort], gloed);
    return this.rijen.position!.length / 3 - 1;
  }

  /** Vierhoek. `maat` is de hele breedte en hoogte in meters, `cel` de maat van een raamvak. */
  vlak(hoeken: readonly [Plek3, Plek3, Plek3, Plek3], verf: Verf, maat: readonly [number, number] = [1, 1], cel = maat,
    hoogtes?: readonly [number, number]) {
    const [a, b, c, d] = hoeken.map((hoek) => new THREE.Vector3(...hoek)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const n = c.clone().sub(a).cross(d.clone().sub(b)).normalize().toArray();
    const [u, v] = maat;
    // Bij een schuine daklijn lopen de voegen toch horizontaal.
    const hoog = (k: number) => k < 2 ? 0 : (hoogtes?.[k === 2 ? 1 : 0] ?? v);
    const i = hoeken.map((hoek, k) => this.punt(hoek, n, verf, [k === 1 || k === 2 ? u : 0, hoog(k), ...cel]));
    this.volgorde.push(i[0]!, i[1]!, i[2]!, i[0]!, i[2]!, i[3]!);
  }

  /** Muur van a naar b, met links onder bij a. Er passen altijd hele raamvakken in. */
  muur(a: Punt, b: Punt, [onder, boven]: readonly [number, number], verf: Verf, vak: readonly [number, number] = [1, 1]) {
    const [lang, hoog] = [Math.hypot(b[0] - a[0], b[1] - a[1]), boven - onder];
    const cel = [lang / Math.max(1, Math.round(lang / vak[0])), hoog / Math.max(1, Math.round(hoog / vak[1]))] as const;
    this.vlak([[a[0], onder, a[1]], [b[0], onder, b[1]], [b[0], boven, b[1]], [a[0], boven, a[1]]], verf, [lang, hoog], cel);
  }

  /** Vlak dat omhoog kijkt; `hoogte` geeft per punt hoe hoog het ligt. In `gaten` komt niets. */
  dek(rand: readonly Punt[], hoogte: (p: Punt) => number, verf: Verf, gaten: readonly (readonly Punt[])[] = []) {
    const alles = [...rand, ...gaten.flat()];
    const vlakken = [rand, ...gaten].map((lijn) => lijn.map(([x, z]) => new THREE.Vector2(x, -z)));
    const eerste = alles.map((p) => this.punt([p[0], hoogte(p), p[1]], [0, 1, 0], verf, [p[0], p[1], 1, 1]))[0]!;
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(vlakken[0]!, vlakken.slice(1))) {
      const [a, b, c] = [alles[i!]!, alles[j!]!, alles[k!]!];
      const op = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) < 0;
      this.volgorde.push(...(op ? [i!, j!, k!] : [k!, j!, i!]).map((n) => n + eerste));
    }
  }

  /** Rechte staaf met vier kanten. */
  staaf(van: Plek3, tot: Plek3, dik: number, verf: Verf) {
    const [a, b] = [new THREE.Vector3(...van), new THREE.Vector3(...tot)];
    const langs = b.clone().sub(a).normalize();
    const opzij = new THREE.Vector3(0, 1, 0).cross(langs);
    if (opzij.lengthSq() < 0.01) opzij.set(1, 0, 0);
    opzij.normalize().multiplyScalar(dik / 2);
    const op = langs.clone().cross(opzij);
    const hoek = (bij: THREE.Vector3, s: number, t: number) => bij.clone().addScaledVector(opzij, s).addScaledVector(op, t).toArray();
    const rond = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
    rond.forEach(([s, t], i) => {
      const [p, q] = rond[(i + 1) % 4]!;
      this.vlak([hoek(a, s, t), hoek(a, p, q), hoek(b, p, q), hoek(b, s, t)], verf);
    });
  }

  /** Ronde wand van een kegel of ring, van `onder` naar `boven`: elk een hoogte en een straal. */
  kegel([x, z]: Punt, onder: readonly [number, number], boven: readonly [number, number], delen: number, verf: Verf) {
    const helling = Math.atan2(onder[1] - boven[1], boven[0] - onder[0]);
    const rij = Array.from({ length: delen + 1 }, (_, i) => {
      const h = (i / delen) * 2 * Math.PI;
      const [s, c] = [Math.sin(h), Math.cos(h)];
      const n: Plek3 = [s * Math.cos(helling), Math.sin(helling), c * Math.cos(helling)];
      return [onder, boven].map(([y, r]) => this.punt([x + s * r, y, z + c * r], n, verf, [0, 0, 1, 1]));
    });
    rij.slice(1).forEach((b, i) => {
      const a = rij[i]!;
      this.volgorde.push(a[0]!, b[0]!, b[1]!, a[0]!, b[1]!, a[1]!);
    });
  }

  /** Een vorm uit dezelfde set als het station, op zijn plek gezet. Metaal glimt als het staal van de hal. */
  neem(vorm: Vorm, [x, y, z]: Plek3, draai: number, gloed = 0.3, soort: keyof typeof SOORT = 'effen') {
    const { position, normal, color, vak, verf } = this.rijen as Record<'position' | 'normal' | 'color' | 'vak' | 'verf', number[]>;
    const eerste = position.length / 3;
    const [c, s] = [Math.cos(draai), Math.sin(draai)];
    const [p, n, k, stof] = ['position', 'normal', 'color', 'stof'].map((naam) => vorm.getAttribute(naam).array) as
      [Float32Array, Float32Array, Float32Array, Float32Array];
    for (let i = 0; i < p.length; i += 3) {
      position.push(x + p[i]! * c + p[i + 2]! * s, y + p[i + 1]!, z - p[i]! * s + p[i + 2]! * c);
      normal.push(n[i]! * c + n[i + 2]! * s, n[i + 1]!, -n[i]! * s + n[i + 2]! * c);
      color.push(k[i]!, k[i + 1]!, k[i + 2]!);
      vak.push(p[i]! + p[i + 1]! * Math.abs(n[i]!), p[i + 2]! + p[i + 1]! * Math.abs(n[i + 2]!), 1, 1);
      verf.push(SOORT[stof[i + 2]! > 0.5 ? 'lichtband' : stof[i + 1]! > 0.5 ? 'staal' : soort], gloed);
    }
    for (const i of vorm.index!.array) this.volgorde.push(eerste + i);
  }

  bouw(): THREE.BufferGeometry {
    const vorm = new THREE.BufferGeometry();
    const maat: Record<string, number> = { vak: 4, verf: 2 };
    for (const [naam, rij] of Object.entries(this.rijen)) vorm.setAttribute(naam, new THREE.Float32BufferAttribute(rij, maat[naam] ?? 3));
    return vorm.setIndex(this.volgorde);
  }
}

/** Zet een omtrek zo neer dat elke muur van punt naar punt naar buiten kijkt. */
export function rondom(rand: readonly Punt[]): (readonly [a: Punt, b: Punt])[] {
  const oppervlak = rand.reduce((som, [x, z], i) => {
    const [p, q] = rand[(i + 1) % rand.length]!;
    return som + x * q - p * z;
  }, 0);
  const lijn = oppervlak < 0 ? rand : rand.toReversed();
  return lijn.map((a, i) => [a, lijn[(i + 1) % lijn.length]!]);
}
