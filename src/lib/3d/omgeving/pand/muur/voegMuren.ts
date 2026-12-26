import { SOORT, type Muurvlak } from '../vlakken';

/** Zo ver mag een hoek van het vlak af liggen, en zo scheef mag een stuk staan (ongeveer 8 graden). */
const NAAST_M = 0.3;
const RECHT = 0.99;

interface Maten {
  soort: Uint8Array;
  normaal: Float32Array;
  oppervlak: Float32Array;
  grond: number;
}

/**
 * Voegt muurdelen in hetzelfde vlak samen, zodat ramen over de hele gevel op één lijn staan.
 * De bron knipt een gevel in stukjes die net niet gelijk liggen. Het grootste stuk bepaalt het vlak; smalle snippers
 * hebben een onbetrouwbare richting en sluiten zich daarbij aan.
 */
export function voegMuren(plek: Float32Array, index: Uint32Array, driehoeken: number[], maten: Maten) {
  const { soort, normaal, oppervlak, grond } = maten;
  const muren: Muurvlak[] = [];
  const muur = new Int32Array(driehoeken.length).fill(-1);
  const volgorde = driehoeken.map((_, i) => i).filter((i) => soort[i] === SOORT.muur).sort((a, b) => oppervlak[b]! - oppervlak[a]!);
  for (const i of volgorde) {
    const hoeken = [0, 1, 2].map((k) => index[driehoeken[i]! + k]! * 3);
    const lengte = Math.hypot(normaal[i * 3]!, normaal[i * 3 + 2]!) || 1;
    const [nx, nz] = [normaal[i * 3]! / lengte, normaal[i * 3 + 2]! / lengte];
    const past = (m: Muurvlak) => m.nx * nx + m.nz * nz > RECHT
      && hoeken.every((p) => Math.abs(plek[p]! * m.nx + plek[p + 2]! * m.nz - m.afstand) < NAAST_M);
    let nummer = muren.findIndex(past);
    if (nummer < 0) {
      const afstand = plek[hoeken[0]!]! * nx + plek[hoeken[0]! + 2]! * nz;
      nummer = muren.push({ nx, nz, afstand, van: Infinity, tot: -Infinity, onder: Infinity, boven: 0, goot: Infinity }) - 1;
    }
    const m = muren[nummer]!;
    muur[i] = nummer;
    for (const q of hoeken) {
      const [langs, y] = [plek[q]! * m.nz - plek[q + 2]! * m.nx, plek[q + 1]! - grond];
      m.van = Math.min(m.van, langs);
      m.tot = Math.max(m.tot, langs);
      m.onder = Math.min(m.onder, y);
      m.boven = Math.max(m.boven, y);
    }
  }
  return { muren, muur };
}
