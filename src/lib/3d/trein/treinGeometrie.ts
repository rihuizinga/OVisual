import * as THREE from 'three';
import type { PadPlek } from '../spoor/spoorpad';
import { PIXELS_PER_METER, type Treinvorm } from './treinvorm';

const HALVE_BREEDTE = 1.42;
const NEUS_M = 1.5;
/** Halve dwarsdoorsnede van onder naar het dak: breedte en hoogte van 0 tot 1. */
const DOORSNEDE = [
  [0.9, 0], [0.98, 0.04], [1, 0.1], [1, 0.35], [1, 0.62], [0.985, 0.74], [0.95, 0.84],
  [0.88, 0.91], [0.74, 0.96], [0.5, 0.985], [0.25, 0.997], [0, 1],
] as const;

/** Breedte van de doorsnede op hoogte 0 tot 1. */
function breedteBij(h: number): number {
  const i = Math.max(1, DOORSNEDE.findIndex(([, hoog]) => hoog >= h));
  const [a, b] = [DOORSNEDE[i - 1]!, DOORSNEDE[i]!];
  return a[0] + ((b[0] - a[0]) * (h - a[1])) / (b[1] - a[1]);
}

export interface Bochtlegger {
  /** Afstand langs het spoor en zijwaarts, naar een punt in de wereld. */
  (langs: number, opzij: number, hoogte: number): [number, number, number];
}

/** Buigt de trein mee met het spoor. */
export function maakBochtlegger(plekOp: (langs: number) => PadPlek, spoorhoogte: number): Bochtlegger {
  return (langs, opzij, hoogte) => {
    const { x, z, dx, dz } = plekOp(langs);
    return [x - dz * opzij, spoorhoogte + hoogte, z + dx * opzij];
  };
}

export class Romp {
  readonly lengte: number;
  private readonly vorm: Treinvorm;
  /** Plekken van de balgen, in meters vanaf de voorkant. */
  readonly grenzen: number[];

  constructor(vorm: Treinvorm, grenzen: number[]) {
    this.vorm = vorm;
    this.lengte = vorm.breedte / PIXELS_PER_METER;
    this.grenzen = grenzen.map((deel) => deel * this.lengte);
  }

  /** Rand op deze plek, vloeiend tussen de punten van de tekening. */
  private rand(waarden: number[], langs: number): number {
    const kolom = Math.max(0, Math.min(this.vorm.breedte - 1, langs * PIXELS_PER_METER));
    const [a, b] = [waarden[Math.floor(kolom)]!, waarden[Math.ceil(kolom)]!];
    return a + (b - a) * (kolom % 1);
  }

  dak(langs: number): number {
    return (this.vorm.hoogte - this.rand(this.vorm.boven, langs)) / PIXELS_PER_METER;
  }

  vloer(langs: number): number {
    return (this.vorm.hoogte - 1 - this.rand(this.vorm.onder, langs)) / PIXELS_PER_METER;
  }

  /** Rond van voren en smaller bij de balgen tussen de bakken. */
  halveBreedte(langs: number): number {
    const totNeus = Math.max(0, Math.min(langs, this.lengte - langs));
    const rond = totNeus >= NEUS_M ? 1 : 0.66 + 0.34 * Math.sqrt(1 - (1 - totNeus / NEUS_M) ** 2);
    const balg = this.grenzen.some((grens) => Math.abs(grens - langs) < 0.32) ? 0.86 : 1;
    return HALVE_BREEDTE * rond * balg;
  }

  /** Halve breedte van de bak op deze hoogte; 0 als dat onder of boven de bak is. */
  breedteOp(langs: number, hoogte: number): number {
    const [vloer, dak] = [this.vloer(langs), this.dak(langs)];
    const h = (hoogte - vloer) / (dak - vloer);
    return h < 0 || h > 1 ? 0 : breedteBij(h) * this.halveBreedte(langs);
  }

  ring(langs: number): { opzij: number; hoogte: number }[] {
    const [vloer, dak, breed] = [this.vloer(langs), this.dak(langs), this.halveBreedte(langs)];
    const kant = DOORSNEDE.map(([b, h]) => ({ opzij: b * breed, hoogte: vloer + h * (dak - vloer) }));
    return [...kant, ...[...kant].reverse().map(({ opzij, hoogte }) => ({ opzij: -opzij, hoogte }))];
  }

  /** Waar het front op deze hoogte en breedte begint, gemeten vanaf het uiteinde. */
  front(hoogte: number, opzij: number, achter: boolean): number {
    const plek = (d: number) => (achter ? this.lengte - d : d);
    const binnen = (d: number) => {
      const breed = this.breedteOp(plek(d), hoogte);
      return breed > 0 && breed >= Math.abs(opzij);
    };
    const eerste = Array.from({ length: 300 }, (_, i) => i * 0.02).find(binnen) ?? 0;
    // Tussen twee stappen zoeken we verder, zodat het vlak niet in trapjes loopt.
    let [buiten, erin] = [Math.max(0, eerste - 0.02), eerste];
    for (let i = 0; i < 6; i++) {
      const half = (buiten + erin) / 2;
      if (binnen(half)) erin = half;
      else buiten = half;
    }
    return plek(erin);
  }

  /** Plekken waar we de bak doorsnijden, dichter op elkaar bij de neus en de balgen. */
  sneden(): number[] {
    const plekken = new Set<number>([0, this.lengte]);
    for (let d = 0.05; d < 6; d += d < 2 ? 0.08 : 0.2) plekken.add(d).add(this.lengte - d);
    for (let s = 6; s < this.lengte - 6; s += 1) plekken.add(s);
    for (const grens of this.grenzen) for (const d of [-0.36, -0.3, 0.3, 0.36]) plekken.add(grens + d);
    return [...plekken].sort((a, b) => a - b);
  }

  /** De bak: ringen langs de lengte, met het zijaanzicht als bekleding. */
  geometrie(leg: Bochtlegger, begin: number): THREE.BufferGeometry {
    const [posities, uv, index]: [number[], number[], number[]] = [[], [], []];
    const sneden = this.sneden();
    const { hoogte, symmetrisch } = this.vorm;
    const punten = DOORSNEDE.length * 2;
    const voegToe = (langs: number, opzij: number, h: number, links: boolean) => {
      posities.push(...leg(begin + langs, opzij, h));
      // Het uiterste puntje van de tekening is maar een streep; neem voor het front de kleur er net achter.
      const u = Math.max(0.3, Math.min(this.lengte - 0.3, langs)) / this.lengte;
      uv.push(links && symmetrisch ? 1 - u : u, (h * PIXELS_PER_METER) / hoogte);
    };
    for (const langs of sneden) this.ring(langs).forEach(({ opzij, hoogte: h }, i) => voegToe(langs, opzij, h, i >= DOORSNEDE.length));
    for (let s = 0; s < sneden.length - 1; s++) {
      for (let p = 0; p < punten - 1; p++) {
        // Midden op het dak liggen twee punten op elkaar, elk met een eigen kant van het zijaanzicht.
        if (p === DOORSNEDE.length - 1) continue;
        const a = s * punten + p;
        index.push(a, a + 1, a + punten, a + 1, a + punten + 1, a + punten);
      }
    }
    for (const achter of [false, true]) {
      const eerste = posities.length / 3;
      const langs = achter ? this.lengte : 0;
      const ring = this.ring(langs);
      for (const { opzij, hoogte: h } of ring) voegToe(langs, opzij, h, false);
      for (let i = 0; i < DOORSNEDE.length - 1; i++) {
        const [a, b, c, d] = [eerste + i, eerste + i + 1, eerste + punten - 1 - i, eerste + punten - 2 - i];
        index.push(...(achter ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
      }
    }
    const geometrie = new THREE.BufferGeometry();
    geometrie.setAttribute('position', new THREE.Float32BufferAttribute(posities, 3));
    geometrie.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometrie.setIndex(index);
    geometrie.computeVertexNormals();
    return geometrie;
  }

  /** Vlak op het front, een paar centimeter ervoor: voorruit of lamp. */
  frontvlak(leg: Bochtlegger, begin: number, achter: boolean, links: number, rechts: number, laag: number, hoog: number) {
    const [posities, index]: [number[], number[]] = [[], []];
    const [kolommen, rijen] = [10, 8];
    for (let r = 0; r <= rijen; r++) {
      for (let k = 0; k <= kolommen; k++) {
        const v = r / rijen;
        // Afgeronde hoeken: boven en onder iets smaller.
        const smal = 1 - 0.1 * Math.abs(2 * v - 1) ** 3;
        const midden = (links + rechts) / 2;
        const opzij = midden + (links + ((rechts - links) * k) / kolommen - midden) * smal;
        const hoogte = laag + (hoog - laag) * v;
        const langs = this.front(hoogte, opzij, achter) + (achter ? 0.03 : -0.03);
        posities.push(...leg(begin + langs, opzij, hoogte + 0.02));
        if (r < rijen && k < kolommen) {
          const a = r * (kolommen + 1) + k;
          index.push(a, a + 1, a + kolommen + 1, a + 1, a + kolommen + 2, a + kolommen + 1);
        }
      }
    }
    const geometrie = new THREE.BufferGeometry();
    geometrie.setAttribute('position', new THREE.Float32BufferAttribute(posities, 3));
    geometrie.setIndex(index);
    geometrie.computeVertexNormals();
    return geometrie;
  }

  /** Wielen en onderstel als vlak aan beide zijden. */
  onderstel(leg: Bochtlegger, begin: number): THREE.BufferGeometry {
    const [posities, uv, index]: [number[], number[], number[]] = [[], [], []];
    const { hoogte, vloer, symmetrisch } = this.vorm;
    const top = (hoogte - vloer) / PIXELS_PER_METER + 0.12;
    const stappen = Math.ceil(this.lengte / 2);
    for (const kant of [-1, 1]) {
      const eerste = posities.length / 3;
      for (let i = 0; i <= stappen; i++) {
        const u = i / stappen;
        for (const h of [0, top]) {
          posities.push(...leg(begin + u * this.lengte, kant * 1.12, h));
          uv.push(kant < 0 && symmetrisch ? 1 - u : u, (h * PIXELS_PER_METER) / hoogte);
        }
        if (i < stappen) {
          const a = eerste + i * 2;
          index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
    }
    const geometrie = new THREE.BufferGeometry();
    geometrie.setAttribute('position', new THREE.Float32BufferAttribute(posities, 3));
    geometrie.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometrie.setIndex(index);
    geometrie.computeVertexNormals();
    return geometrie;
  }
}
