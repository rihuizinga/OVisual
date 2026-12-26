import * as THREE from 'three';
import type { PadPlek } from '../../spoor/spoorpad';
import { daglicht, lamplicht, TUSSEN_LAMPEN_M, type Tunnelstuk } from './licht';

/** Halve breedte en hoogte van een buis met één spoor; nagemaakt, want de bron kent alleen de lijn. */
export const [HALF_M, HOOG_M] = [2.9, 6.2];
/** Een punt per kwart van de afstand tussen twee lampen is te grof voor hun lichtvlek; acht is genoeg. */
const STAP_M = TUSSEN_LAMPEN_M / 8;
/** Zo lang is de open bak met muren waarmee het spoor omhoogkomt. */
export const BAK_M = 110;

/** Een punt van de doorsnede: opzij en omhoog, in meters. */
type Hoek = readonly [opzij: number, y: number];
type Licht = [lamp: number, dag: number];
type Kleur = readonly [number, number, number];

const [LAMPKLEUR, DAGKLEUR]: [Kleur, Kleur] = [[1, 0.8, 0.55], [0.8, 0.9, 1]];
const [ROND, LAMP, DAG] = [0.03, 0.4, 0.62];

const WAND: Hoek[] = [0, 0.9, 1.8, 2.6, 3.4, 4.2, 5.2].map((y) => [-HALF_M, y]);
const RING: Hoek[] = [...WAND, [-2.1, HOOG_M], [2.1, HOOG_M], ...WAND.map(([x, y]): Hoek => [-x, y]).reverse()];
const koker = (x: number, y: number, dik: number): Hoek[] =>
  [[x - dik, y - dik], [x - dik, y + dik], [x + dik, y + dik], [x + dik, y - dik], [x - dik, y - dik]];

/** Alles wat over de hele lengte doorloopt, met zijn eigen tint. */
const DOORLOPEND: { hoeken: Hoek[]; tint: number }[] = [
  { hoeken: RING, tint: 1 },
  // De tunnelvloer, net boven het grindbed langs het spoor.
  { hoeken: [[-HALF_M, 0.02], [-1.9, 0.02]], tint: 0.7 },
  // Vluchtpad met leuning.
  { hoeken: [[HALF_M, 1], [2, 1], [2, 0]], tint: 1.15 },
  { hoeken: koker(2.78, 2, 0.03), tint: 1.7 },
  // Kabels op de andere wand.
  ...[1.5, 1.68, 1.86, 2.2].map((y, i) => ({ hoeken: koker(-2.82, y, i === 3 ? 0.06 : 0.035), tint: i === 3 ? 0.9 : 0.35 })),
];

/** Verzamelt vlakken langs de lijn. Per punt bewaren we het licht van de lampen en van de dag apart, want de dag verandert. */
class Buis {
  private plek: number[] = [];
  private uv: number[] = [];
  private index: number[] = [];
  private licht: number[] = [];

  constructor(private plekOp: (langs: number) => PadPlek) {}

  /** `hoeken` mag per plek anders zijn, maar met evenveel punten. */
  trek(van: number, tot: number, hoeken: (langs: number) => readonly Hoek[], licht: (langs: number, y: number) => Licht) {
    const aantal = Math.max(1, Math.round((tot - van) / STAP_M));
    for (let i = 0; i <= aantal; i++) {
      const langs = van + ((tot - van) * i) / aantal;
      const { x, z, dx, dz } = this.plekOp(langs);
      const rij = hoeken(langs);
      let om = 0;
      rij.forEach(([opzij, y], h) => {
        const eerder = rij[h - 1];
        if (eerder) om += Math.hypot(opzij - eerder[0], y - eerder[1]);
        const punt = this.plek.length / 3;
        this.plek.push(x - dz * opzij, y, z + dx * opzij);
        this.uv.push(langs - van, om);
        this.licht.push(...licht(langs, y));
        if (i > 0 && h > 0) this.index.push(punt - rij.length - 1, punt - 1, punt, punt - rij.length - 1, punt, punt - rij.length);
      });
    }
  }

  maak() {
    const vorm = new THREE.BufferGeometry()
      .setAttribute('position', new THREE.Float32BufferAttribute(this.plek, 3))
      .setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
      .setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(this.plek.length), 3))
      .setIndex(this.index);
    const kleur = vorm.getAttribute('color');
    /** `dag` is 1 op een heldere dag en 0 in de nacht. */
    const zetDag = (dag: number) => {
      for (let i = 0; i < kleur.count; i++) {
        const [lamp, buiten] = [this.licht[i * 2]! * LAMP, this.licht[i * 2 + 1]! * DAG * dag];
        const [r, g, b] = LAMPKLEUR.map((deel, k) => ROND + deel * lamp + DAGKLEUR[k]! * buiten) as [number, number, number];
        kleur.setXYZ(i, r, g, b);
      }
      kleur.needsUpdate = true;
    };
    zetDag(1);
    return { vorm, zetDag };
  }
}

/**
 * Een moot van de buis met alles wat doorloopt, en bij een uitgang de bak met steeds lagere muren. Het licht zit in de punten, dat kost
 * bij het tekenen niets.
 */
export function bouwBuis(plekOp: (langs: number) => PadPlek, stuk: Tunnelstuk, van: number, tot: number) {
  const buis = new Buis(plekOp);
  const { open } = stuk;
  for (const { hoeken, tint } of DOORLOPEND) {
    buis.trek(van, tot, () => hoeken, (langs, y) => [lamplicht(langs - stuk.van, y) * tint, daglicht(langs, stuk) * tint]);
  }
  if (open && (open === 'tot' ? tot === stuk.tot : van === stuk.van)) {
    const [begin, heen] = open === 'tot' ? [tot, 1] : [van, -1];
    const hoog = (langs: number) => 0.3 + (HOOG_M - 0.3) * (1 - Math.abs(langs - begin) / BAK_M);
    for (const kant of [-HALF_M, HALF_M]) {
      buis.trek(begin, begin + heen * BAK_M, (langs) => [[kant, 0], [kant, hoog(langs)], [kant * 1.12, hoog(langs)]], () => [0, 1]);
    }
  }
  return buis.maak();
}
