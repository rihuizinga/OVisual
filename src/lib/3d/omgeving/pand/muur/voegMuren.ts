import { SOORT, type Muurvlak } from '../vlakken';

/** Zo ver mag een hoek van het vlak af liggen, en zo scheef mag een stuk staan (ongeveer 8 graden). */
const NAAST_M = 0.3;
const RECHT = 0.99;
/** Zit er zoveel ruimte tussen, dan zijn het twee muren. */
const KIER_M = 0.05;

interface Maten {
  soort: Uint8Array;
  normaal: Float32Array;
  oppervlak: Float32Array;
  grond: number;
}

const LEEG = { van: Infinity, tot: -Infinity, onder: Infinity, boven: 0, goot: Infinity };

/**
 * Stukken in hetzelfde vlak die elkaar niet raken, zoals twee uitgebouwde vleugels, worden aparte muren met elk hun eigen maten.
 * Anders verdeelt de gevel zijn ramen ook over de leegte ertussen, en past er bijna nergens een heel raam.
 */
function splitsLosse(vlakken: Muurvlak[], muur: Int32Array, meet: (i: number, vlak: Muurvlak) => number[][]) {
  const muren: Muurvlak[] = [];
  const perVlak = vlakken.map((): { i: number; van: number; tot: number; hoeken: number[][] }[] => []);
  muur.forEach((nummer, i) => {
    if (nummer < 0) return;
    const hoeken = meet(i, vlakken[nummer]!);
    const langs = hoeken.map(([x]) => x!);
    perVlak[nummer]!.push({ i, van: Math.min(...langs), tot: Math.max(...langs), hoeken });
  });
  perVlak.forEach((stukken, nummer) => {
    let m: Muurvlak | null = null;
    for (const { i, van, tot, hoeken } of stukken.sort((a, b) => a.van - b.van)) {
      if (!m || van > m.tot + KIER_M) muren.push(m = { ...vlakken[nummer]! });
      muur[i] = muren.length - 1;
      m.van = Math.min(m.van, van);
      m.tot = Math.max(m.tot, tot);
      for (const [, y] of hoeken) [m.onder, m.boven] = [Math.min(m.onder, y!), Math.max(m.boven, y!)];
    }
  });
  return { muren, muur };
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
    if (nummer < 0) nummer = muren.push({ ...LEEG, nx, nz, afstand: plek[hoeken[0]!]! * nx + plek[hoeken[0]! + 2]! * nz }) - 1;
    muur[i] = nummer;
  }
  return splitsLosse(muren, muur, (i, { nx, nz }) => [0, 1, 2].map((k) => {
    const p = index[driehoeken[i]! + k]! * 3;
    return [plek[p]! * nz - plek[p + 2]! * nx, plek[p + 1]! - grond];
  }));
}
