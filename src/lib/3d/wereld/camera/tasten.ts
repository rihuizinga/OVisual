import { inRand, naarRand, type Rand } from '../../navigatie/rand';
import type { Vrij } from '../plaats/muren';
import type { Hindernis, Plaats } from '../typen';

const STAP_M = 0.2;
/** Muren op de kaart zijn op een halve meter nauwkeurig: loop je er vlak langs, dan lijk je er even in te staan. */
const SPELING_M = 0.5;

const langs = (van: Plaats, r: Plaats, ver: number): [number, number, number] => [van.x + r.x * ver, van.y + r.y * ver, van.z + r.z * ver];

/** Voelt met kleine stapjes waar iets begint, voor wat alleen kan zeggen of een plek dicht is. */
export const tast = (dicht: (x: number, y: number, z: number) => boolean): Vrij => (van, richting, ver) => {
  let vast = dicht(van.x, van.y, van.z);
  for (let m = STAP_M; m < ver + STAP_M; m += STAP_M) {
    const hier = Math.min(m, ver);
    if (!dicht(...langs(van, richting, hier))) {
      vast = false;
      continue;
    }
    if (vast && hier <= SPELING_M) continue;
    if (vast) return 0;
    let [vrij, raak] = [Math.max(0, m - STAP_M), hier];
    for (let i = 0; i < 4; i++) {
      const midden = (vrij + raak) / 2;
      if (dicht(...langs(van, richting, midden))) raak = midden;
      else vrij = midden;
    }
    return vrij;
  }
  return ver;
};

const randen = new WeakMap<Hindernis, Rand>();
function randVan(ding: Hindernis): Rand {
  const rand = randen.get(ding) ?? naarRand(ding.vlak);
  randen.set(ding, rand);
  return rand;
}

/** Waar de lijn een rechtopstaand ding in gaat, zoals een kast of schap; oneindig als hij erlangs gaat. */
function raakDing(ding: Hindernis, van: Plaats, richting: Plaats): number {
  const rand = randVan(ding);
  const inHoogte = (y: number) => y > ding.van && y < ding.tot;
  // Wie er al in staat, zoals op de rand van een bank, kijkt er gewoon uit.
  if (inHoogte(van.y) && inRand(rand, van.x, van.z)) return Infinity;
  let dichtst = Infinity;
  for (const y of [ding.van, ding.tot]) {
    const ver = (y - van.y) / (richting.y || 1e-9);
    if (ver > 0 && inRand(rand, van.x + richting.x * ver, van.z + richting.z * ver)) dichtst = Math.min(dichtst, ver);
  }
  for (let i = 0, j = rand.length - 2; i < rand.length; j = i, i += 2) {
    const [ax, az] = [rand[j]! - van.x, rand[j + 1]! - van.z];
    const [zx, zz] = [rand[i]! - rand[j]!, rand[i + 1]! - rand[j + 1]!];
    const det = richting.x * zz - richting.z * zx;
    if (Math.abs(det) < 1e-9) continue;
    const ver = (ax * zz - az * zx) / det;
    const deel = (ax * richting.z - az * richting.x) / det;
    if (ver > 0 && deel >= 0 && deel <= 1 && inHoogte(van.y + richting.y * ver)) dichtst = Math.min(dichtst, ver);
  }
  return dichtst;
}

/** Hoe ver je komt tussen losse dingen die de camera tegenhouden. */
export const vrijVan = (dingen: readonly Hindernis[]): Vrij => (van, richting, ver) =>
  dingen.reduce((dichtst, ding) => Math.min(dichtst, raakDing(ding, van, richting)), ver);
