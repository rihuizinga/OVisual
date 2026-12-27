import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import { BOUWDELEN, NAAMBORDEN, type Bouwdeel, type Gevelsoort } from './maten';

/** Zo hoog steekt de rand boven het dak uit. */
const DAKRAND_M = 0.5;

const oppervlak = (rand: readonly Punt[]) => rand.reduce((som, [x, z], i) => {
  const [nx, nz] = rand[(i + 1) % rand.length]!;
  return som + (x * nz - nx * z) / 2;
}, 0);
/** Rondom met de buitenkant steeds aan dezelfde hand; een hof draait andersom. */
export const richtbaar = (rand: readonly Punt[], hof = false): readonly Punt[] =>
  (oppervlak(rand) > 0 === hof ? rand : rand.toReversed());

/** Verzamelt alle vlakken in één vorm; `gevel` vertelt de grafische kaart vak, laag en soort, `cel` de maat van een vak. */
class Vlakken {
  private readonly plek: number[] = [];
  private readonly normaal: number[] = [];
  private readonly gevel: number[] = [];
  private readonly cel: number[] = [];
  private readonly volgorde: number[] = [];

  /** Een muur krijgt altijd een heel aantal vakken en lagen, zodat er nooit een half raam op de hoek zit. */
  muur(a: Punt, b: Punt, [onder, boven]: readonly [number, number], soort: Gevelsoort) {
    const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (lang < 0.05) return;
    const [vakken, lagen] = [Math.max(1, Math.round(lang / soort.vak)), Math.max(1, Math.round((boven - onder) / soort.laag))];
    const buiten = [-(b[1] - a[1]) / lang, 0, (b[0] - a[0]) / lang];
    const eerste = this.plek.length / 3;
    for (const [[x, z], vak] of [[a, 0], [b, vakken]] as const) {
      for (const [y, laag] of [[onder, 0], [boven, lagen]] as const) {
        this.plek.push(x, y, z);
        this.normaal.push(...buiten);
        this.gevel.push(vak, laag, soort.nummer);
        this.cel.push(lang / vakken, (boven - onder) / lagen);
      }
    }
    this.volgorde.push(eerste, eerste + 2, eerste + 1, eerste + 1, eerste + 2, eerste + 3);
  }

  dak(rand: readonly Punt[], y: number, gaten: readonly (readonly Punt[])[] = []) {
    const punt = ([x, z]: Punt) => new THREE.Vector2(x, -z);
    const [omtrek, open] = [rand.map(punt), gaten.map((gat) => gat.map(punt))];
    const alle = [...rand, ...gaten.flat()];
    const eerste = this.plek.length / 3;
    for (const [x, z] of alle) {
      this.plek.push(x, y, z);
      this.normaal.push(0, 1, 0);
      this.gevel.push(x, z, -1);
      this.cel.push(1, 1);
    }
    for (const hoeken of THREE.ShapeUtils.triangulateShape(omtrek, open)) {
      const [i, j, k] = hoeken.map((n) => alle[n]!) as [Punt, Punt, Punt];
      const op = (j[0] - i[0]) * (k[1] - i[1]) - (k[0] - i[0]) * (j[1] - i[1]) < 0;
      this.volgorde.push(...(op ? hoeken : hoeken.toReversed()).map((n) => n + eerste));
    }
  }

  bouw(): THREE.BufferGeometry {
    const vorm = new THREE.BufferGeometry();
    vorm.setAttribute('position', new THREE.Float32BufferAttribute(this.plek, 3));
    vorm.setAttribute('normal', new THREE.Float32BufferAttribute(this.normaal, 3));
    vorm.setAttribute('gevel', new THREE.Float32BufferAttribute(this.gevel, 3));
    vorm.setAttribute('cel', new THREE.Float32BufferAttribute(this.cel, 2));
    return vorm.setIndex(this.volgorde);
  }
}

function zetDeel(vlakken: Vlakken, { rand, hof, gevels, top }: Bouwdeel) {
  const rondom = (lijn: readonly Punt[], vanaf: number) => lijn.forEach((a, i) => {
    const b = lijn[(i + 1) % lijn.length]!;
    gevels.forEach(([onder, soort], k) => {
      const boven = gevels[k + 1]?.[0] ?? top;
      if (boven > vanaf) vlakken.muur(a, b, [Math.max(onder, vanaf), boven], soort);
    });
  });
  rondom(richtbaar(rand), -Infinity);
  if (hof) {
    rondom(richtbaar(hof.rand, true), hof.y);
    vlakken.dak(hof.rand, hof.y);
  }
  vlakken.dak(rand, top - DAKRAND_M, hof ? [hof.rand] : []);
}

/** De naam als vlakjes vlak voor de gevel; de letters zelf staan in het beeld. */
export function bouwNaamborden(verhouding: number): THREE.BufferGeometry {
  const [plek, uv, volgorde]: [number[], number[], number[]] = [[], [], []];
  for (const { a, b, langs, y, hoog } of NAAMBORDEN) {
    const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dz] = [(b[0] - a[0]) / lang, (b[1] - a[1]) / lang];
    const eerste = plek.length / 3;
    const half = (hoog * verhouding) / 2;
    for (const [opzij, u] of [[-half, 0], [half, 1]] as const) {
      for (const [omhoog, v] of [[0, 0], [hoog, 1]] as const) {
        plek.push(a[0] + dx * (langs + opzij) - dz * 0.08, y + omhoog, a[1] + dz * (langs + opzij) + dx * 0.08);
        uv.push(u, v);
      }
    }
    volgorde.push(eerste, eerste + 2, eerste + 1, eerste + 1, eerste + 2, eerste + 3);
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return vorm.setIndex(volgorde);
}

export function bouwBlokken(): THREE.BufferGeometry {
  const vlakken = new Vlakken();
  for (const deel of BOUWDELEN) zetDeel(vlakken, deel);
  return vlakken.bouw();
}
