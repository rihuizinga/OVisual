import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Punt } from '../../spoor/spoorpad';
import type { Drie } from './vormen';

/** Verzamelt losse vlakken tot één vorm. Texturen lopen in meters door, zodat naden overal kloppen. */
/**
 * Een vlak op de kaart eindigt vaak op zijn eerste punt. De vlakverdeler haalt dat laatste punt weg zonder het te zeggen, en dan schuiven
 * alle hoeken van de openingen een plaats op: de vloer ligt er dan dicht overheen.
 */
function zonderSluitpunt(vlak: readonly Punt[]): THREE.Vector2[] {
  const [[x, z], [ex, ez]] = [vlak[0]!, vlak.at(-1)!];
  return (x === ex && z === ez ? vlak.slice(0, -1) : vlak).map((punt) => new THREE.Vector2(...punt));
}

export class Oppervlak {
  private plek: number[] = [];
  private uv: number[] = [];
  private kleur: number[] = [];
  private index: number[] = [];

  get leeg() {
    return this.index.length === 0;
  }

  private punt([x, y, z]: Drie, [u, v]: Punt, tint: number): number {
    this.plek.push(x, y, z);
    this.uv.push(u, v);
    this.kleur.push(tint, tint, tint);
    return this.plek.length / 3 - 1;
  }

  /** Vier hoeken op volgorde rond. `tint` maakt een hoek donkerder, voor schaduw in een hoek. */
  vierhoek(hoeken: readonly [Drie, Drie, Drie, Drie], uv: readonly [Punt, Punt, Punt, Punt], tint: readonly number[] = [1, 1, 1, 1]) {
    const [a, b, c, d] = hoeken.map((hoek, i) => this.punt(hoek, uv[i]!, tint[i]!)) as [number, number, number, number];
    this.index.push(a, b, c, a, c, d);
  }

  /** Plat vlak met openingen; `midden` legt het patroon recht op de lengteas. */
  vlak(omtrek: readonly Punt[], y: number, gaten: readonly (readonly Punt[])[] = [], tint = 1) {
    const [rand, openingen] = [zonderSluitpunt(omtrek), gaten.map(zonderSluitpunt)];
    // De vlakverdeler wil de buitenrand en de gaten in tegengestelde richting.
    if (THREE.ShapeUtils.isClockWise(rand)) rand.reverse();
    for (const gat of openingen) if (!THREE.ShapeUtils.isClockWise(gat)) gat.reverse();
    const eerste = this.plek.length / 3;
    for (const p of [...rand, ...openingen.flat()]) this.punt([p.x, y, p.y], [p.x, p.y], tint);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(rand, openingen)) {
      this.index.push(eerste + a!, eerste + c!, eerste + b!);
    }
  }

  /** Strook langs het spoor tussen twee randen, in stukken zodat bochten kloppen. */
  strook(
    us: readonly number[],
    rand: (u: number) => readonly [number, number],
    y: number,
    midden: (u: number) => number = () => 0,
    tint: number | readonly [links: number, rechts: number] = 1,
  ) {
    const [links, rechts] = typeof tint === 'number' ? [tint, tint] : tint;
    for (let i = 1; i < us.length; i++) {
      const [u0, u1] = [us[i - 1]!, us[i]!];
      const [[l0, r0], [l1, r1], m0, m1] = [rand(u0), rand(u1), midden(u0), midden(u1)];
      this.vierhoek(
        [
          [l0, y, u0],
          [l1, y, u1],
          [r1, y, u1],
          [r0, y, u0],
        ],
        [
          [l0 - m0, u0],
          [l1 - m1, u1],
          [r1 - m1, u1],
          [r0 - m0, u0],
        ],
        [links, links, rechts, rechts],
      );
    }
  }

  /** Rechte wand langs een lijn, met `onder` en `boven` als tint van de voet en de top. */
  wand(lijn: readonly Punt[], y0: number, y1: number, { onder = 0.78, boven = 1 }: { onder?: number; boven?: number } = {}) {
    let weg = 0;
    for (let i = 1; i < lijn.length; i++) {
      const [[ax, az], [bx, bz]] = [lijn[i - 1]!, lijn[i]!];
      const verder = weg + Math.hypot(bx - ax, bz - az);
      this.vierhoek(
        [
          [ax, y0, az],
          [bx, y0, bz],
          [bx, y1, bz],
          [ax, y1, az],
        ],
        [
          [weg, y0],
          [verder, y0],
          [verder, y1],
          [weg, y1],
        ],
        [onder, onder, boven, boven],
      );
      weg = verder;
    }
  }

  /** Rond lichaam met een doorlopend patroon, zoals een betegelde kolom. Het profiel geeft per hoogte de straal. */
  rond([x, z]: Punt, profiel: readonly (readonly [straal: number, y: number])[], zijden = 24) {
    const omtrek = 2 * Math.PI * profiel[0]![0];
    for (let i = 1; i < profiel.length; i++) {
      const [[r0, y0], [r1, y1]] = [profiel[i - 1]!, profiel[i]!];
      for (let k = 0; k < zijden; k++) {
        const [a, b] = [(k / zijden) * Math.PI * 2, ((k + 1) / zijden) * Math.PI * 2];
        const op = (hoek: number, r: number, y: number): Drie => [x + Math.cos(hoek) * r, y, z + Math.sin(hoek) * r];
        const uv = (t: number, y: number): Punt => [t * omtrek, y];
        this.vierhoek(
          [op(b, r0, y0), op(a, r0, y0), op(a, r1, y1), op(b, r1, y1)],
          [uv((k + 1) / zijden, y0), uv(k / zijden, y0), uv(k / zijden, y1), uv((k + 1) / zijden, y1)],
        );
      }
    }
  }

  bouw(): THREE.BufferGeometry {
    const vorm = new THREE.BufferGeometry();
    vorm.setAttribute('position', new THREE.Float32BufferAttribute(this.plek, 3));
    vorm.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    vorm.setAttribute('color', new THREE.Float32BufferAttribute(this.kleur, 3));
    vorm.setIndex(this.index);
    vorm.computeVertexNormals();
    return vorm;
  }
}

/** Naast elkaar liggende vlakken delen hun hoeken, zodat het licht vloeiend over de bocht loopt. */
export function glad(vorm: THREE.BufferGeometry): THREE.BufferGeometry {
  for (const naam of ['uv', 'normal', 'color']) vorm.deleteAttribute(naam);
  const heel = mergeVertices(vorm, 0.001);
  heel.computeVertexNormals();
  return heel;
}
