import * as THREE from 'three';
import type { Beeld, Vel } from './vel';

export type Punt3 = readonly [x: number, y: number, z: number];
type Van = readonly [van: number, tot: number];
export type Kleur = readonly [r: number, g: number, b: number];

/** `maal` boven 1 is licht dat erop valt, zoals in een koeling. */
export const kleur = (naam: string, maal = 1): Kleur => {
  const { r, g, b } = new THREE.Color(naam);
  return [r * maal, g * maal, b * maal];
};

export type Zijde = 'voor' | 'achter' | 'boven' | 'onder' | 'links' | 'rechts';

interface Doos {
  /** Midden van de onderkant. */
  op: Punt3;
  maat: Punt3;
  kleur: Kleur;
  /** Plaatje per kant; de rest is effen. */
  beeld?: Partial<Record<Zijde, Beeld>>;
  /** Kanten die niemand ziet. */
  zonder?: readonly Zijde[];
}

/** Verzamelt vlakken tot één vorm. `zet` bepaalt waar in de winkel het volgende meubel staat. */
export class Bouwer {
  private readonly plekken: number[] = [];
  private readonly normalen: number[] = [];
  private readonly kleuren: number[] = [];
  private readonly uv: number[] = [];
  private readonly index: number[] = [];
  private readonly vel: Vel;
  private stand = new THREE.Matrix4();

  constructor(vel: Vel) {
    this.vel = vel;
  }

  zet(x = 0, y = 0, z = 0, draai = 0) {
    this.stand = new THREE.Matrix4().makeRotationY(draai).setPosition(x, y, z);
    return this;
  }

  /** Zoveel hoekpunten van driehoeken zijn er nu; daarmee kun je later een deel overslaan. */
  get lengte() {
    return this.index.length;
  }

  /** Vierhoek linksom gezien van voren: linksonder, rechtsonder, rechtsboven, linksboven. */
  vlak(punten: readonly [Punt3, Punt3, Punt3, Punt3], tint: Kleur | readonly Kleur[], beeld: Beeld = this.vel.effen) {
    const eerste = this.plekken.length / 3;
    const [a, b, , d] = punten.map((punt) => new THREE.Vector3(...punt).applyMatrix4(this.stand)) as THREE.Vector3[];
    const n = b!.clone().sub(a!).cross(d!.clone().sub(a!)).normalize();
    punten.forEach((punt, i) => {
      const { x, y, z } = new THREE.Vector3(...punt).applyMatrix4(this.stand);
      this.plekken.push(x, y, z);
      this.normalen.push(n.x, n.y, n.z);
      this.kleuren.push(...(typeof tint[0] === 'number' ? (tint as Kleur) : (tint as readonly Kleur[])[i]!));
      this.uv.push(beeld[0] + (i === 1 || i === 2 ? beeld[2] : 0), beeld[1] + (i > 1 ? beeld[3] : 0));
    });
    this.index.push(eerste, eerste + 1, eerste + 2, eerste, eerste + 2, eerste + 3);
  }

  /** Rechtop vlak dat naar voren kijkt, van `x0` tot `x1` en van `y0` tot `y1`. */
  paneel([x0, x1]: Van, [y0, y1]: Van, z: number, tint: Kleur | readonly Kleur[], beeld?: Beeld) {
    this.vlak([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], tint, beeld);
  }

  /** Ronde schijf die naar voren kijkt, met het hele plaatje erop. */
  schijf([x, y, z]: Punt3, straal: number, [u, v, breed, hoog]: Beeld, hoeken = 32) {
    const eerste = this.plekken.length / 3;
    const n = new THREE.Vector3(0, 0, 1).transformDirection(this.stand);
    const rond = Array.from({ length: hoeken }, (_, i) => (i / hoeken) * Math.PI * 2).map((a) => [Math.cos(a), Math.sin(a)] as const);
    for (const [cx, cy] of [[0, 0] as const, ...rond]) {
      const punt = new THREE.Vector3(x + cx * straal, y + cy * straal, z).applyMatrix4(this.stand);
      this.plekken.push(punt.x, punt.y, punt.z);
      this.normalen.push(n.x, n.y, n.z);
      this.kleuren.push(1, 1, 1);
      // Net binnen de rand van het plaatje, zodat de achtergrond er niet omheen piept.
      this.uv.push(u + breed * (0.5 + cx * 0.48), v + hoog * (0.5 + cy * 0.48));
    }
    for (let i = 0; i < hoeken; i++) this.index.push(eerste, eerste + 1 + i, eerste + 1 + ((i + 1) % hoeken));
  }

  doos({ op: [x, y, z], maat: [b, h, d], kleur: tint, beeld = {}, zonder = [] }: Doos) {
    const [x0, x1, y1, z0, z1] = [x - b / 2, x + b / 2, y + h, z - d / 2, z + d / 2];
    const kanten: Record<Zijde, [Punt3, Punt3, Punt3, Punt3]> = {
      voor: [[x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1]],
      achter: [[x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0]],
      boven: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
      onder: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]],
      links: [[x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0]],
      rechts: [[x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1]],
    };
    for (const [zijde, punten] of Object.entries(kanten) as [Zijde, (typeof kanten)[Zijde]][]) {
      if (!zonder.includes(zijde)) this.vlak(punten, tint, beeld[zijde]);
    }
  }

  /** Neemt een vorm van three.js over, op zijn plek in het meubel. */
  neem(vorm: THREE.BufferGeometry, tint: Kleur) {
    const eerste = this.plekken.length / 3;
    vorm.applyMatrix4(this.stand);
    const [plek, normaal, index] = [vorm.getAttribute('position'), vorm.getAttribute('normal'), vorm.getIndex()];
    for (let i = 0; i < plek.count; i++) {
      this.plekken.push(plek.getX(i), plek.getY(i), plek.getZ(i));
      this.normalen.push(normaal.getX(i), normaal.getY(i), normaal.getZ(i));
      this.kleuren.push(...tint);
      this.uv.push(this.vel.effen[0], this.vel.effen[1]);
    }
    for (let i = 0; i < (index?.count ?? plek.count); i++) this.index.push(eerste + (index ? index.getX(i) : i));
    vorm.dispose();
  }

  /** Staande buis of ronde poot. */
  buis([x, y, z]: Punt3, straal: number, hoog: number, tint: Kleur, hoeken = 10) {
    this.neem(new THREE.CylinderGeometry(straal, straal, hoog, hoeken).translate(x, y + hoog / 2, z), tint);
  }

  maak(): THREE.BufferGeometry {
    const vorm = new THREE.BufferGeometry();
    vorm.setAttribute('position', new THREE.Float32BufferAttribute(this.plekken, 3));
    vorm.setAttribute('normal', new THREE.Float32BufferAttribute(this.normalen, 3));
    vorm.setAttribute('color', new THREE.Float32BufferAttribute(this.kleuren, 3));
    vorm.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    vorm.setIndex(this.index);
    return vorm;
  }
}
