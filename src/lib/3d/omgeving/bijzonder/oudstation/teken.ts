import * as THREE from 'three';
import { kijkkant, type Plek } from '../stationsplein/bak';
import { DWARS, LANGS } from './maten';

/** Dezelfde nummers staan in `materiaal.ts`. */
export const STOF = {
  baksteen: 0, steen: 1, leien: 2, zink: 3, raam: 4, glas: 5, koepel: 6, open: 7, metaal: 8, blauw: 9, rooster: 10,
  donkersteen: 11, ribbel: 12,
} as const;
export type Stof = keyof typeof STOF;
/** Plek langs het gebouw, ervoor en omhoog. */
export type Lokaal = readonly [u: number, v: number, y: number];

type Bereik = readonly [van: number, tot: number];

const naarPlek = ([u, v, y]: Lokaal): Plek => [u * LANGS[0] + v * DWARS[0], y, u * LANGS[1] + v * DWARS[1]];

/** Tekent alle vlakken van het gebouw in één vorm. */
export class Tekenblad {
  private readonly plek: number[] = [];
  private readonly normaal: number[] = [];
  /** Per hoekpunt: stof, meters langs en omhoog, en voor een raam de maat. */
  private readonly stof: number[] = [];

  /** Vlak met vier hoeken op rij rondom, zichtbaar vanaf de kant waar `naar` heen wijst. */
  vlak(hoeken: readonly [Lokaal, Lokaal, Lokaal, Lokaal], stof: Stof, naar: Lokaal, op?: readonly (readonly [number, number])[], maat = 0) {
    const plekken = hoeken.map(naarPlek) as [Plek, Plek, Plek, Plek];
    const { volgorde, loodlijn } = kijkkant(plekken, naarPlek(naar));
    const langsU = Math.abs(naar[1]) >= Math.abs(naar[0]);
    for (const i of volgorde) {
      const [u, v, y] = hoeken[i]!;
      this.plek.push(...plekken[i]!);
      this.normaal.push(...loodlijn);
      const [a, b] = op?.[i] ?? [langsU ? u : v, naar[2] > 0.9 ? v : y];
      this.stof.push(STOF[stof], a, b, maat);
    }
  }

  /** Rechte doos zonder onderkant. */
  doos([u1, u2]: Bereik, [v1, v2]: Bereik, [y1, y2]: Bereik, stof: Stof, onder = false) {
    this.vlak([[u1, v2, y1], [u2, v2, y1], [u2, v2, y2], [u1, v2, y2]], stof, [0, 1, 0]);
    this.vlak([[u1, v1, y1], [u2, v1, y1], [u2, v1, y2], [u1, v1, y2]], stof, [0, -1, 0]);
    this.vlak([[u1, v1, y1], [u1, v2, y1], [u1, v2, y2], [u1, v1, y2]], stof, [-1, 0, 0]);
    this.vlak([[u2, v1, y1], [u2, v2, y1], [u2, v2, y2], [u2, v1, y2]], stof, [1, 0, 0]);
    this.vlak([[u1, v1, y2], [u2, v1, y2], [u2, v2, y2], [u1, v2, y2]], stof, [0, 0, 1]);
    if (onder) this.vlak([[u1, v1, y1], [u2, v1, y1], [u2, v2, y1], [u1, v2, y1]], stof, [0, 0, -1]);
  }

  maakVorm(): THREE.BufferGeometry {
    const vorm = new THREE.BufferGeometry();
    vorm.setAttribute('position', new THREE.Float32BufferAttribute(this.plek, 3));
    vorm.setAttribute('normal', new THREE.Float32BufferAttribute(this.normaal, 3));
    return vorm.setAttribute('stof', new THREE.Float32BufferAttribute(this.stof, 4));
  }
}
