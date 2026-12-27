import type { Punt } from '../../spoor/spoorpad';
import { oppervlak, zijde } from '@/lib/wegen/grenzen';
import { maakGolf, type Golf } from './hoogte/golf';
import { hoogteVan, type Gronddeel, type Peil } from './typen';

/** Zijde waar hoge en lage grond elkaar raken. Van a naar b ligt de lage kant links. */
export interface Rand {
  a: Punt;
  b: Punt;
  laag: 'laag' | 'water';
  /** Hoogte van de lage grond. */
  onder: number;
  /** Hoogte van de hoge kant; zonder is dat de stoep. Alleen tussen twee stukken water op een ander peil. */
  boven?: number;
}

const LAAGSTE: Record<Peil, number> = { hoog: 0, voet: 0, laag: 1, water: 2 };

/** Zoekt alle stoepranden en kademuren. Een brug ligt boven andere grond en grenst alleen aan stukken van dezelfde brug. */
export const zoekRanden = (delen: readonly Gronddeel[], straal: number): Rand[] =>
  [false, true].flatMap((brug) => randenTussen(delen.filter((deel) => !!deel.brug === brug), straal));

/** Zijden die twee stukken grond op een ander peil delen. */
function randenTussen(delen: readonly Gronddeel[], straal: number): Rand[] {
  const zijden = new Map<string, { a: Punt; b: Punt; peil: Peil; hoogte: number; elders?: number | undefined }>();
  const randen: Rand[] = [];
  for (const deel of delen) {
    const { peil, ringen, elders } = deel;
    const hoogte = hoogteVan(deel);
    ringen.forEach((ring, nummer) => {
      // Buitenrand en gaten lopen op de kaart niet altijd dezelfde kant op; hier ligt het stuk zelf steeds rechts.
      const goed = oppervlak(ring) > 0 === (nummer === 0);
      ring.forEach((punt, i) => {
        if (Math.abs(punt[0]) > straal || Math.abs(punt[1]) > straal) return;
        const volgende = ring[(i + 1) % ring.length]!;
        const [a, b] = goed ? [punt, volgende] : [volgende, punt];
        const naam = zijde(a, b);
        const buur = zijden.get(naam);
        if (!buur) return void zijden.set(naam, { a, b, peil, hoogte, elders });
        // Horen beide kanten ergens anders bij, dan ligt de rand daar ook al.
        const verst = Math.max(Math.abs(punt[0]), Math.abs(punt[1]));
        if (verst < Math.min(elders ?? 0, buur.elders ?? 0)) return;
        const zelfde = LAAGSTE[buur.peil] === LAAGSTE[peil];
        if (zelfde && (peil !== 'water' || hoogte === buur.hoogte)) return;
        const buurHoog = zelfde ? buur.hoogte > hoogte : LAAGSTE[buur.peil] < LAAGSTE[peil];
        const [hoog, laag] = buurHoog ? [buur, { peil, hoogte }] : [{ a, b, hoogte }, buur];
        if (laag.peil !== 'laag' && laag.peil !== 'water') return;
        randen.push({ a: hoog.a, b: hoog.b, laag: laag.peil, onder: laag.hoogte, ...(zelfde && { boven: hoog.hoogte }) });
      });
    });
  }
  return randen;
}

export interface Randvorm {
  plekken: Float32Array;
  normalen: Float32Array;
  /** Meters langs en dwars op de rand. */
  uv: Float32Array;
}

const BAND_BREED = 0.14;
const BAND_BOVEN = 0.012;

/** Knipt randen waar de straat van helling verandert. */
export const knikRanden = (randen: readonly Rand[], golf: Golf): Rand[] => randen.flatMap((rand) => {
  const punten = golf.knik(rand.a, rand.b);
  return punten.slice(1).map((b, i) => ({ ...rand, a: punten[i]!, b }));
});

/** Band bovenop de rand en een staande kant tot onder de lage grond. */
export function maakRandvorm(randen: readonly Rand[], golf: Golf = maakGolf(undefined)): Randvorm {
  const [plekken, normalen, uv]: [number[], number[], number[]] = [[], [], []];
  const vlak = (hoeken: [number, number, number, number, number][], normaal: [number, number, number]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, y, z, u, v] = hoeken[i]!;
      plekken.push(x, y, z);
      normalen.push(...normaal);
      uv.push(u, v);
    }
  };
  for (const { a, b, laag, onder: grond, boven } of randen) {
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (lengte < 0.01) continue;
    const [rx, rz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
    // Rechts van de looprichting ligt de hoge kant.
    const [hx, hz] = [-rz * BAND_BREED, rx * BAND_BREED];
    const begin = Math.abs(a[0] * 0.73 + a[1] * 0.61) % 1;
    const eind = begin + lengte;
    const [onderA, onderB] = [a, b].map((p) => golf.hoogte(p, grond, laag === 'water') - 0.02) as [number, number];
    const [topA, topB] = [a, b].map((p) => golf.hoogte(p, boven ?? 0, boven !== undefined) + BAND_BOVEN) as [number, number];
    vlak([
      [a[0] + hx, topA, a[1] + hz, begin, BAND_BREED], [b[0] + hx, topB, b[1] + hz, eind, BAND_BREED],
      [b[0], topB, b[1], eind, 0], [a[0], topA, a[1], begin, 0],
    ], [0, 1, 0]);
    vlak([
      [a[0], topA, a[1], begin, 0], [b[0], topB, b[1], eind, 0],
      [b[0], onderB, b[1], eind, onderB - topB], [a[0], onderA, a[1], begin, onderA - topA],
    ], [rz, 0, -rx]);
  }
  return { plekken: new Float32Array(plekken), normalen: new Float32Array(normalen), uv: new Float32Array(uv) };
}
