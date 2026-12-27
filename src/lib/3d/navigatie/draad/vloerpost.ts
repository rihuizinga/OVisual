import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Vloer } from '../../wereld/typen';

/** De hoogte van een vloer als getallen: een plat of schuin vlak, een trap van opzij gezien, of een raster voor al het andere. */
type Hoogtepost =
  | { x: number; z: number; y: number; perX: number; perZ: number }
  | { x: number; z: number; opX: number; opZ: number; profiel: Float32Array }
  | { x: number; z: number; breed: number; hoogtes: Float32Array };

/** Een vloer zonder functies: die kunnen niet mee naar een andere rekendraad. */
export type Vloerpost = Omit<Vloer, 'hoogte' | 'open' | 'trede'> & { hoog: Hoogtepost; kanDicht: boolean };

/** Zoveel mag een vlak van de echte vloer afwijken; daarboven nemen we een raster. */
const AFWIJKING_M = 0.004;
const [PROFIEL_M, RASTER_M] = [0.02, 0.25];
/** Op zoveel plekken per kant kijken we of het klopt. */
const KIJK = 6;
/** Over zo'n stukje meten we welke kant een trap op gaat. */
const VOEL_M = 0.05;

function kaderVan({ vlak }: Vloer) {
  const [xs, zs] = [vlak.map(([x]) => x), vlak.map(([, z]) => z)];
  return { x1: Math.min(...xs), x2: Math.max(...xs), z1: Math.min(...zs), z2: Math.max(...zs) };
}

/** Hoeken, en plekken verspreid over de vloer. */
function proefplekken(vloer: Vloer): Punt[] {
  const { x1, x2, z1, z2 } = kaderVan(vloer);
  const uit: Punt[] = [...vloer.vlak];
  for (let i = 0; i <= KIJK; i++) {
    for (let j = 0; j <= KIJK; j++) {
      const plek: Punt = [x1 + ((x2 - x1) * i) / KIJK, z1 + ((z2 - z1) * j) / KIJK];
      if (ligtIn(plek, vloer.vlak)) uit.push(plek);
    }
  }
  return uit;
}

function klopt(vloer: Vloer, hoog: Hoogtepost): boolean {
  const na = leesHoogte(hoog);
  return proefplekken(vloer).every(([x, z]) => Math.abs(vloer.hoogte(x, z) - na(x, z)) < AFWIJKING_M);
}

function alsVlak(vloer: Vloer): Hoogtepost | null {
  const { hoogte } = vloer;
  const { x1, x2, z1, z2 } = kaderVan(vloer);
  const [x, z] = [(x1 + x2) / 2, (z1 + z2) / 2];
  const [dx, dz] = [(x2 - x1) / 4 || 1, (z2 - z1) / 4 || 1];
  const y = hoogte(x, z);
  const [perX, perZ] = [(hoogte(x + dx, z) - y) / dx, (hoogte(x, z + dz) - y) / dz];
  const hoog = { x, z, y, perX, perZ };
  return klopt(vloer, hoog) ? hoog : null;
}

/** Een trap gaat maar één kant op omhoog; dwars daarop is hij vlak. Zo blijven de knikken boven en onder precies goed. */
function alsProfiel(vloer: Vloer): Hoogtepost | null {
  const { hoogte, vlak } = vloer;
  let [opX, opZ, steil] = [0, 0, 0];
  for (const [px, pz] of proefplekken(vloer)) {
    const [dx, dz] = [hoogte(px + VOEL_M, pz) - hoogte(px - VOEL_M, pz), hoogte(px, pz + VOEL_M) - hoogte(px, pz - VOEL_M)];
    const hier = Math.hypot(dx, dz);
    if (hier > steil) [opX, opZ, steil] = [dx / hier, dz / hier, hier];
  }
  if (steil === 0) return null;
  const langs = vlak.map(([px, pz]) => px * opX + pz * opZ);
  const [begin, eind] = [Math.min(...langs), Math.max(...langs)];
  const [mx, mz] = vlak.reduce(([a, b], [px, pz]) => [a + px / vlak.length, b + pz / vlak.length], [0, 0]);
  const terug = begin - (mx * opX + mz * opZ);
  const [x, z] = [mx + opX * terug, mz + opZ * terug];
  const profiel = new Float32Array(Math.ceil((eind - begin) / PROFIEL_M) + 2);
  for (let i = 0; i < profiel.length; i++) profiel[i] = hoogte(x + opX * i * PROFIEL_M, z + opZ * i * PROFIEL_M);
  const hoog = { x, z, opX, opZ, profiel };
  return klopt(vloer, hoog) ? hoog : null;
}

function alsRaster(vloer: Vloer): Hoogtepost {
  const { x1, x2, z1, z2 } = kaderVan(vloer);
  const [breed, lang] = [Math.ceil((x2 - x1) / RASTER_M) + 2, Math.ceil((z2 - z1) / RASTER_M) + 2];
  const hoogtes = new Float32Array(breed * lang);
  for (let i = 0; i < hoogtes.length; i++) hoogtes[i] = vloer.hoogte(x1 + (i % breed) * RASTER_M, z1 + Math.floor(i / breed) * RASTER_M);
  return { x: x1, z: z1, breed, hoogtes };
}

export function pakVloer(vloer: Vloer): Vloerpost {
  const { id, soort, laag, vlak, gaten, geschat, wachtbaar, poort, stroom } = vloer;
  const kanDicht = vloer.open !== undefined;
  const hoog = alsVlak(vloer) ?? alsProfiel(vloer) ?? alsRaster(vloer);
  return { id, soort, laag, vlak, gaten, geschat, wachtbaar, poort, stroom, kanDicht, hoog };
}

function leesHoogte(hoog: Hoogtepost): Vloer['hoogte'] {
  if ('y' in hoog) return (x, z) => hoog.y + (x - hoog.x) * hoog.perX + (z - hoog.z) * hoog.perZ;
  if ('profiel' in hoog) {
    const { profiel, opX, opZ } = hoog;
    return (x, z) => {
      const langs = Math.max(0, Math.min(profiel.length - 1.001, ((x - hoog.x) * opX + (z - hoog.z) * opZ) / PROFIEL_M));
      const i = Math.floor(langs);
      return profiel[i]! + (profiel[i + 1]! - profiel[i]!) * (langs - i);
    };
  }
  const { breed, hoogtes } = hoog;
  const lang = hoogtes.length / breed;
  return (x, z) => {
    const kolom = Math.max(0, Math.min(breed - 1.001, (x - hoog.x) / RASTER_M));
    const rij = Math.max(0, Math.min(lang - 1.001, (z - hoog.z) / RASTER_M));
    const [k, r] = [Math.floor(kolom), Math.floor(rij)];
    const [a, b] = [kolom - k, rij - r];
    const op = (dk: number, dr: number) => hoogtes[(r + dr) * breed + k + dk]!;
    return (op(0, 0) * (1 - a) + op(1, 0) * a) * (1 - b) + (op(0, 1) * (1 - a) + op(1, 1) * a) * b;
  };
}

/** Weer een vloer om op te lopen. `isOpen` geldt alleen voor deuren en poortjes die dicht kunnen. */
export function leesVloer({ hoog, kanDicht, ...rest }: Vloerpost, isOpen: () => boolean): Vloer {
  return { ...rest, hoogte: leesHoogte(hoog), ...(kanDicht && { open: isOpen }) };
}
