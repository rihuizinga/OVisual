import * as THREE from 'three';

export type Punt3 = readonly [langs: number, hoogte: number, opzij: number];
/** Kleur, soms met doorzicht. `metaal` van 0 tot 1 en `glad` zeggen hoe het materiaal zich gedraagt; zie `stof`. */
export type Kleur = readonly [r: number, g: number, b: number, a?: number, metaal?: number, glad?: number];

/** Lange vlakken knippen we in stukken, anders steken ze in een bocht uit de trein. */
const STUK_M = 1.5;

export const kleur = (naam: string, maal = 1): Kleur => {
  const { r, g, b } = new THREE.Color(naam);
  return [r * maal, g * maal, b * maal];
};

/** Kleur met een eigen materiaal: staal, keramiek of kunststof. Werkt alleen waar het materiaal `aard` aan heeft staan. */
export function stof(naam: string, metaal: number, glad: number): Kleur {
  const [r, g, b] = kleur(naam);
  return [r, g, b, 1, metaal, glad];
}

/** Hergebruikt voor elk vlak: een trein heeft er tienduizenden. */
const [haaks, zijde] = [new THREE.Vector3(), new THREE.Vector3()];

const tussen = (a: Punt3, b: Punt3, t: number): Punt3 =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Verzamelt vlakken en dozen in de rechte trein tot één vorm: één tekenopdracht voor alles samen. */
export class Bouwer {
  private readonly posities: number[] = [];
  private readonly normalen: number[] = [];
  private readonly kleuren: number[] = [];
  private readonly uv: number[] = [];
  private readonly index: number[] = [];
  private readonly bewegingen: number[] = [];
  private readonly aarden: number[] = [];
  private readonly metAlfa: boolean;
  /** Verschuiving van het treindeel binnen de hele trein. */
  begin = 0;
  /** Zoveel deuren hebben de treindelen hiervoor samen. */
  eersteDeur = 0;
  /** Hoe de volgende vlakken met een deur meebewegen: langs de trein, naar buiten, en welke deur (zie `bijDeur`). */
  beweeg: readonly [number, number, number] = [0, 0, 0];

  /** 1 voor een ruimte zonder ramen: daar komt geen zon. */
  beschut = 0;

  /** Deel van de textuur voor de volgende vlakken: links, onder, rechts, boven. */
  uitsnede: readonly [number, number, number, number] = [0, 0, 1, 1];

  /** Zoveel punten staan erin. */
  get aantal(): number {
    return this.posities.length / 3;
  }

  /** Kant en nummer van een deur in één getal, voor het derde getal van `beweeg`. */
  bijDeur(nummer: number, kant: number): number {
    return kant * (1 + this.eersteDeur + nummer);
  }

  constructor(metAlfa = false) {
    this.metAlfa = metAlfa;
  }

  /** Vierhoek; `a`-`b` en `d`-`c` lopen langs de trein. Met `tint2` verloopt de kleur naar de kant van `d`-`c`. */
  vlak(a: Punt3, b: Punt3, c: Punt3, d: Punt3, tint: Kleur, tint2 = tint) {
    const [u0, v0, u1, v1] = this.uitsnede;
    const stukken = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / STUK_M));
    const n = haaks.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(zijde.set(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize();
    for (let i = 0; i <= stukken; i++) {
      const t = i / stukken;
      const eerste = this.posities.length / 3;
      for (const [punt, w] of [[tussen(a, b, t), 0], [tussen(d, c, t), 1]] as const) {
        this.posities.push(punt[0] + this.begin, punt[1], punt[2]);
        this.normalen.push(n.x, n.y, n.z);
        const verf = w ? tint2 : tint;
        this.kleuren.push(verf[0], verf[1], verf[2]);
        if (this.metAlfa) this.kleuren.push(verf[3] ?? 1);
        this.uv.push(u0 + (u1 - u0) * t, v0 + (v1 - v0) * w);
        this.bewegingen.push(this.beweeg[0], this.beweeg[1], this.beweeg[2]);
        this.aarden.push(this.beschut, tint[4] ?? 0, tint[5] ?? 0);
      }
      if (i < stukken) this.index.push(eerste, eerste + 2, eerste + 1, eerste + 2, eerste + 3, eerste + 1);
    }
  }

  doos([langs, hoogte, opzij]: Punt3, [lang, breed, hoog]: readonly [number, number, number], tint: Kleur) {
    const [x0, x1, y0, y1] = [langs - lang / 2, langs + lang / 2, hoogte - hoog / 2, hoogte + hoog / 2];
    const [z0, z1] = [opzij - breed / 2, opzij + breed / 2];
    this.vlak([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], tint);
    this.vlak([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], tint);
    this.vlak([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], tint);
    this.vlak([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], tint);
    this.vlak([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], tint);
    this.vlak([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], tint);
  }

  /** Buis van `a` naar `b`, als zeskant. */
  buis(a: Punt3, b: Punt3, tint: Kleur, straal = 0.018) {
    const as = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const u = new THREE.Vector3(0, 0, 1);
    if (Math.abs(as.z) > 0.9) u.set(0, 1, 0);
    const v = u.clone().cross(as).normalize();
    const rand = ([langs, hoogte, opzij]: Punt3, k: number): Punt3 => {
      const [p, q] = [Math.cos((k * Math.PI) / 3) * straal, Math.sin((k * Math.PI) / 3) * straal];
      return [langs + u.x * p + v.x * q, hoogte + u.y * p + v.y * q, opzij + u.z * p + v.z * q];
    };
    for (let i = 0; i < 6; i++) this.vlak(rand(a, i), rand(b, i), rand(b, i + 1), rand(a, i + 1), tint);
  }

  paal(langs: number, opzij: number, van: number, tot: number, tint: Kleur, straal = 0.018) {
    this.buis([langs, van, opzij], [langs, tot, opzij], tint, straal);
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
      this.uv.push(this.uitsnede[0], this.uitsnede[1]);
      this.bewegingen.push(this.beweeg[0], this.beweeg[1], this.beweeg[2]);
      this.aarden.push(this.beschut, tint[4] ?? 0, tint[5] ?? 0);
    }
    const index = vorm.getIndex();
    for (let i = 0; i < (index?.count ?? plek.count); i++) this.index.push(eerste + (index ? index.getX(i) : i));
    vorm.dispose();
  }

  /** Maakt de vorm en laat alle getallen los: een bouwer is daarna leeg, ook als iets hem nog vasthoudt. */
  maak(): THREE.BufferGeometry {
    const vorm = new THREE.BufferGeometry();
    vorm.setAttribute('position', new THREE.Float32BufferAttribute(this.posities, 3));
    vorm.setAttribute('normal', new THREE.Float32BufferAttribute(this.normalen, 3));
    vorm.setAttribute('color', new THREE.Float32BufferAttribute(this.kleuren, this.metAlfa ? 4 : 3));
    vorm.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.bewegingen.some(Boolean)) vorm.setAttribute('beweeg', new THREE.Float32BufferAttribute(this.bewegingen, 3));
    if (this.aarden.some(Boolean)) vorm.setAttribute('aard', new THREE.Float32BufferAttribute(this.aarden, 3));
    vorm.setIndex(this.index);
    for (const lijst of [this.posities, this.normalen, this.kleuren, this.uv, this.index, this.bewegingen, this.aarden]) lijst.length = 0;
    return vorm;
  }
}
