import * as THREE from 'three';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Punt } from '../../../spoor/spoorpad';
import { driehoeken } from '../../straat/vormen';

/** Wat de grafische kaart op een vlak tekent; dezelfde nummers staan in `materiaal.ts`. */
export const VLAK = {
  lappen: 0, baksteen: 1, grond: 2, staal: 3, beton: 4, hout: 5, dek: 6, asfalt: 7,
  roest: 8, wit: 9, grijs: 10, riet: 11, doek: 12, grind: 13,
  steenpad: 14, koepelglas: 15, padband: 16, golfplaat: 17, spijlen: 18, chroom: 19,
} as const;
export type Vlak = keyof typeof VLAK;
export type Plek = readonly [x: number, y: number, z: number];

/** Verzamelt alle vlakken van het plein, de kade en de bruggen in één vorm: samen één tekenopdracht. */
export interface Bak {
  plek: number[];
  normaal: number[];
  /** Soort vlak en de afstand langs een muur of brug. */
  vlak: number[];
}

/** Een plat vlak op één hoogte, met gaten. */
export function legVlak({ plek, normaal, vlak }: Bak, ringen: readonly Punt[][], soort: Vlak, y: number) {
  for (const punt of driehoeken(ringen).flat()) {
    plek.push(punt[0], y, punt[1]);
    normaal.push(0, 1, 0);
    vlak.push(VLAK[soort], 0);
  }
}

const min = (a: Plek, b: Plek): Plek => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const inproduct = (a: Plek, b: Plek) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kruis = (a: Plek, b: Plek): Plek => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** In welke volgorde vier hoeken twee driehoeken maken die je ziet vanaf de kant waar `naar` heen wijst, en de loodlijn daarbij. */
export function kijkkant([a, b, c, d]: readonly [Plek, Plek, Plek, Plek], naar: Plek): { volgorde: readonly number[]; loodlijn: Plek } {
  // Met de diagonalen klopt het ook als twee hoeken samenvallen, zoals bij een punt van een dak.
  const n = kruis(min(c, a), min(d, b));
  const kant = (Math.sign(inproduct(n, naar)) || 1) / (Math.hypot(...n) || 1);
  return { volgorde: kant > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], loodlijn: [n[0] * kant, n[1] * kant, n[2] * kant] };
}

/** Vier hoeken op rij rondom, zichtbaar vanaf de kant waar `naar` heen wijst. `langs` is de afstand bij hoek 1 en 4, en bij 2 en 3. */
export function legVierhoek(bak: Bak, hoeken: readonly [Plek, Plek, Plek, Plek], soort: Vlak, naar: Plek, langs = [0, 0]) {
  const { volgorde, loodlijn } = kijkkant(hoeken, naar);
  for (const i of volgorde) {
    bak.plek.push(...hoeken[i]!);
    bak.normaal.push(...loodlijn);
    bak.vlak.push(VLAK[soort], langs[i === 1 || i === 2 ? 1 : 0]!);
  }
}

/** Staande kanten langs alle randen, met de buitenkant naar buiten: bij een gat is dat het gat in. */
export function legZijkant(bak: Bak, ringen: readonly Punt[][], soort: Vlak, van: number, tot: number) {
  ringen.forEach((ring, nummer) => {
    const kant = (oppervlak(ring) > 0 ? 1 : -1) * (nummer === 0 ? 1 : -1);
    let langs = 0;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]!;
      const ver = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (ver < 0.01) return;
      const hoeken = [[a[0], van, a[1]], [b[0], van, b[1]], [b[0], tot, b[1]], [a[0], tot, a[1]]] as const;
      legVierhoek(bak, hoeken, soort, [kant * (b[1] - a[1]), 0, -kant * (b[0] - a[0])], [langs, langs + ver]);
      langs += ver;
    });
  });
}

/** Een balk van a naar b. `breed` is de maat opzij, `hoog` de maat haaks daarop. */
export function legBalk(bak: Bak, a: Plek, b: Plek, [breed, hoog]: readonly [number, number], soort: Vlak, opzij?: Plek) {
  const as = min(b, a);
  const ruw = opzij ?? (Math.abs(as[0]) + Math.abs(as[2]) < 1e-6 ? [1, 0, 0] as const : kruis([0, 1, 0], as));
  const maat = (v: Plek, lengte: number): Plek => {
    const deel = lengte / 2 / Math.hypot(...v);
    return [v[0] * deel, v[1] * deel, v[2] * deel];
  };
  const [zij, op] = [maat(ruw, breed), maat(kruis(as, ruw), hoog)];
  const schuif = (p: Plek, i: number, j: number, as: 0 | 1 | 2) => p[as] + zij[as] * i + op[as] * j;
  const hoek = (p: Plek, i: number, j: number): Plek => [schuif(p, i, j, 0), schuif(p, i, j, 1), schuif(p, i, j, 2)];
  const ver = [0, Math.hypot(...as)];
  for (const [kant, naar] of [[1, zij], [-1, [-zij[0], -zij[1], -zij[2]]]] as const) {
    legVierhoek(bak, [hoek(a, kant, -1), hoek(b, kant, -1), hoek(b, kant, 1), hoek(a, kant, 1)], soort, naar as Plek, ver);
  }
  for (const [kant, naar] of [[1, op], [-1, [-op[0], -op[1], -op[2]]]] as const) {
    legVierhoek(bak, [hoek(a, -1, kant), hoek(b, -1, kant), hoek(b, 1, kant), hoek(a, 1, kant)], soort, naar as Plek, ver);
  }
}

export function maakVorm({ plek, normaal, vlak }: Bak): THREE.BufferGeometry {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setAttribute('normal', new THREE.Float32BufferAttribute(normaal, 3));
  return vorm.setAttribute('vlak', new THREE.Float32BufferAttribute(vlak, 2));
}
