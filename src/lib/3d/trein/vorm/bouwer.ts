import * as THREE from 'three';

export type Punt3 = readonly [langs: number, hoogte: number, opzij: number];
export type Kleur = readonly [r: number, g: number, b: number, a?: number];

/** Lange vlakken knippen we in stukken, anders steken ze in een bocht uit de trein. */
const STUK_M = 1.5;

export const kleur = (naam: string, maal = 1): Kleur => {
  const { r, g, b } = new THREE.Color(naam);
  return [r * maal, g * maal, b * maal];
};

const tussen = (a: Punt3, b: Punt3, t: number): Punt3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Verzamelt vlakken en dozen in de rechte trein tot één vorm: één tekenopdracht voor alles samen. */
export class Bouwer {
  private readonly posities: number[] = [];
  private readonly normalen: number[] = [];
  private readonly kleuren: number[] = [];
  private readonly uv: number[] = [];
  private readonly index: number[] = [];
  private readonly bewegingen: number[] = [];
  private readonly metAlfa: boolean;
  /** Verschuiving van het treindeel binnen de hele trein. */
  begin = 0;
  /** Hoe de volgende vlakken met een deur meebewegen: opzij van de trein, naar buiten, en welke kant. */
  beweeg: readonly [number, number, number] = [0, 0, 0];

  constructor(metAlfa = false) {
    this.metAlfa = metAlfa;
  }

  /** Vierhoek; `a`-`b` en `d`-`c` lopen langs de trein. */
  vlak(a: Punt3, b: Punt3, c: Punt3, d: Punt3, tint: Kleur) {
    const stukken = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / STUK_M));
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]] as [number[], number[]];
    const n = new THREE.Vector3(...(u as [number, number, number])).cross(new THREE.Vector3(...(v as [number, number, number]))).normalize();
    for (let i = 0; i <= stukken; i++) {
      const t = i / stukken;
      const eerste = this.posities.length / 3;
      for (const [punt, w] of [[tussen(a, b, t), 0], [tussen(d, c, t), 1]] as const) {
        this.posities.push(punt[0] + this.begin, punt[1], punt[2]);
        this.normalen.push(n.x, n.y, n.z);
        this.kleuren.push(tint[0], tint[1], tint[2]);
        if (this.metAlfa) this.kleuren.push(tint[3] ?? 1);
        this.uv.push(t, w);
        this.bewegingen.push(...this.beweeg);
      }
      if (i < stukken) this.index.push(eerste, eerste + 2, eerste + 1, eerste + 2, eerste + 3, eerste + 1);
    }
  }

  doos([langs, hoogte, opzij]: Punt3, [lang, breed, hoog]: readonly [number, number, number], tint: Kleur) {
    const [x0, x1, y0, y1, z0, z1] = [langs - lang / 2, langs + lang / 2, hoogte - hoog / 2, hoogte + hoog / 2, opzij - breed / 2, opzij + breed / 2];
    this.vlak([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], tint);
    this.vlak([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], tint);
    this.vlak([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], tint);
    this.vlak([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], tint);
    this.vlak([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], tint);
    this.vlak([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], tint);
  }

  /** Staande buis, als zeskant. */
  paal(langs: number, opzij: number, van: number, tot: number, tint: Kleur, straal = 0.018) {
    for (let i = 0; i < 6; i++) {
      const [p, q] = [i, i + 1].map((k) => [langs + Math.cos((k * Math.PI) / 3) * straal, opzij + Math.sin((k * Math.PI) / 3) * straal]);
      this.vlak([p![0]!, tot, p![1]!], [q![0]!, tot, q![1]!], [q![0]!, van, q![1]!], [p![0]!, van, p![1]!], tint);
    }
  }

  /** Neemt een los gemaakte vorm over in één kleur. */
  neemOver(vorm: THREE.BufferGeometry, tint: Kleur) {
    const eerste = this.posities.length / 3;
    const [plek, normaal] = [vorm.getAttribute('position'), vorm.getAttribute('normal')];
    for (let i = 0; i < plek.count; i++) {
      this.posities.push(plek.getX(i) + this.begin, plek.getY(i), plek.getZ(i));
      this.normalen.push(normaal.getX(i), normaal.getY(i), normaal.getZ(i));
      this.kleuren.push(tint[0], tint[1], tint[2]);
      if (this.metAlfa) this.kleuren.push(tint[3] ?? 1);
      this.uv.push(0, 0);
      this.bewegingen.push(...this.beweeg);
    }
    const index = vorm.getIndex();
    for (let i = 0; i < (index?.count ?? plek.count); i++) this.index.push(eerste + (index ? index.getX(i) : i));
    vorm.dispose();
  }

  maak(): THREE.BufferGeometry {
    const vorm = new THREE.BufferGeometry();
    vorm.setAttribute('position', new THREE.Float32BufferAttribute(this.posities, 3));
    vorm.setAttribute('normal', new THREE.Float32BufferAttribute(this.normalen, 3));
    vorm.setAttribute('color', new THREE.Float32BufferAttribute(this.kleuren, this.metAlfa ? 4 : 3));
    vorm.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.bewegingen.some(Boolean)) vorm.setAttribute('beweeg', new THREE.Float32BufferAttribute(this.bewegingen, 3));
    vorm.setIndex(this.index);
    return vorm;
  }
}
