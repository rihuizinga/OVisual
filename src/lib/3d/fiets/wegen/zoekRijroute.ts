import type { Punt } from '../../spoor/spoorpad';
import type { Wegsoort } from '../typen';
import type { Rijvlak } from './rijvlak';

const VAK_M = 1;
/** Hoe graag je ergens rijdt: een fietspad gaat voor, over de stoep liever niet. */
const MOEITE: Record<Wegsoort, number> = { fietspad: 1, straat: 1.3, 'drukke weg': 4, parkeervak: 5, voetgebied: 6 };
const RAND = 1.6;
const BUREN = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Wachtrij die steeds het voordeligste vak geeft. */
function maakHoop() {
  const rij: [prijs: number, vak: number][] = [];
  const wissel = (a: number, b: number) => void ([rij[a], rij[b]] = [rij[b]!, rij[a]!]);
  return {
    leeg: () => rij.length === 0,
    voeg(prijs: number, vak: number) {
      rij.push([prijs, vak]);
      for (let i = rij.length - 1; i > 0; ) {
        const ouder = (i - 1) >> 1;
        if (rij[ouder]![0] <= rij[i]![0]) break;
        wissel(i, ouder);
        i = ouder;
      }
    },
    pak(): number {
      const [, vak] = rij[0]!;
      const laatste = rij.pop()!;
      if (rij.length === 0) return vak;
      rij[0] = laatste;
      for (let i = 0; ; ) {
        const [l, r] = [i * 2 + 1, i * 2 + 2];
        let klein = i;
        if (l < rij.length && rij[l]![0] < rij[klein]![0]) klein = l;
        if (r < rij.length && rij[r]![0] < rij[klein]![0]) klein = r;
        if (klein === i) return vak;
        wissel(i, klein);
        i = klein;
      }
    },
  };
}

/** Haalt de trapjes van het rooster eruit: elk punt schuift naar het midden van zijn buren. */
function strijkGlad(punten: Punt[], past: (punt: Punt) => boolean): Punt[] {
  let uit = punten;
  for (let ronde = 0; ronde < 8; ronde++) {
    uit = uit.map((punt, i): Punt => {
      const [voor, na] = [uit[i - 1], uit[i + 1]];
      if (!voor || !na) return punt;
      const nieuw: Punt = [(voor[0] + punt[0] * 2 + na[0]) / 4, (voor[1] + punt[1] * 2 + na[1]) / 4];
      return past(nieuw) ? nieuw : punt;
    });
  }
  return uit;
}

/** Hoe moeilijk elk vak is, één keer uitgerekend per kaart: er rijden veel fietsers over dezelfde straten. */
const kaarten = new WeakMap<Rijvlak['soort'], Float32Array>();
function moeitekaart(soort: Rijvlak['soort'], vakken: number) {
  const kaart = kaarten.get(soort) ?? new Float32Array(vakken).fill(-1);
  kaarten.set(soort, kaart);
  return kaart;
}

/** Prettigste weg om te fietsen, over fietspaden en straten. `null` als er geen aaneengesloten weg bekend is. */
export function zoekRijroute({ soort, straal }: Rijvlak, van: Punt, naar: Punt): Punt[] | null {
  const breed = Math.ceil((straal * 2) / VAK_M);
  const midden = (vak: number): Punt => [((vak % breed) + 0.5) * VAK_M - straal, (Math.floor(vak / breed) + 0.5) * VAK_M - straal];
  const vakVan = ([x, z]: Punt) => Math.floor((z + straal) / VAK_M) * breed + Math.floor((x + straal) / VAK_M);
  const moeite = moeitekaart(soort, breed * breed);
  const prijsVan = (vak: number) => {
    if (moeite[vak]! >= 0) return moeite[vak]!;
    const [x, z] = midden(vak);
    const hier = soort(x, z);
    const rondom = BUREN.slice(0, 4).filter(([dx, dz]) => soort(x + dx * 0.7, z + dz * 0.7)).length;
    return (moeite[vak] = hier && rondom >= 3 ? MOEITE[hier] * (rondom === 4 ? 1 : RAND) : Infinity);
  };
  /** Een smalle kier tussen twee stukken weg kan een muurtje of heg zijn: daar steken we niet over. */
  const isHeel = (vak: number, dx: number, dz: number) => {
    const [x, z] = midden(vak);
    return [0.2, 0.4, 0.6, 0.8].every((deel) => soort(x + dx * deel, z + dz * deel) !== null);
  };
  const [begin, eind] = [vakVan(van), vakVan(naar)];
  if (!(begin >= 0 && eind >= 0 && begin < breed * breed && eind < breed * breed)) return null;
  const kosten = new Float64Array(breed * breed).fill(Infinity);
  const vorige = new Int32Array(breed * breed).fill(-1);
  const gehad = new Uint8Array(breed * breed);
  const [ex, ez] = midden(eind);
  const hoop = maakHoop();
  kosten[begin] = 0;
  hoop.voeg(0, begin);
  while (!hoop.leeg()) {
    const vak = hoop.pak();
    if (vak === eind) break;
    if (gehad[vak]) continue;
    gehad[vak] = 1;
    for (const [dx, dz] of BUREN) {
      const buur = vak + dz * breed + dx;
      if (buur < 0 || buur >= breed * breed || gehad[buur]) continue;
      const prijs = kosten[vak]! + Math.hypot(dx, dz) * prijsVan(buur);
      if (prijs >= kosten[buur]! || !isHeel(vak, dx, dz)) continue;
      [kosten[buur], vorige[buur]] = [prijs, vak];
      const [x, z] = midden(buur);
      hoop.voeg(prijs + Math.hypot(x - ex, z - ez), buur);
    }
  }
  if (!Number.isFinite(kosten[eind]!)) return null;
  const punten: Punt[] = [];
  for (let vak = eind; vak >= 0; vak = vorige[vak]!) punten.push(midden(vak));
  return strijkGlad(punten.reverse(), ([x, z]) => soort(x, z) !== null);
}
