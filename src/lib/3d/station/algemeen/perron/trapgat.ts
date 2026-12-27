import type { Punt } from '../../../spoor/spoorpad';
import { ligtBinnen } from '../../basis/vlakzoeker';

/** Zo'n klein beetje blijft een opening binnen de rand: een gat dat de rand raakt, kun je niet uit een vlak snijden. */
const BINNEN = 0.985;
const STUK_M = 0.4;
const MIN_M2 = 0.3;
/** Zo breed blijft het randje vloer tussen twee trappen. */
const TUSSEN_M = 0.03;

export type Vierkant = [Punt, Punt, Punt, Punt];

const kruis = (a: Punt, b: Punt, [x, z]: Punt) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
const maat = (vlak: readonly Punt[]) => vlak.reduce((som, a, i) => {
  const b = vlak[(i + 1) % vlak.length]!;
  return som + (a[0] * b[1] - b[0] * a[1]) / 2;
}, 0);

const middenVan = (vlak: readonly Punt[]): Punt =>
  [vlak.reduce((som, [x]) => som + x, 0) / vlak.length, vlak.reduce((som, [, z]) => som + z, 0) / vlak.length];

/** Houdt het deel van een vlak dat aan de goede kant van een lijn ligt; `kant` 1 is waar `kruis` positief is. */
function snijHalf(vlak: readonly Punt[], a: Punt, b: Punt, kant: number): Punt[] {
  return vlak.flatMap((q, k): Punt[] => {
    const p = vlak.at(k - 1)!;
    const [dp, dq] = [kruis(a, b, p) * kant, kruis(a, b, q) * kant];
    const t = dp / (dp - dq);
    const snede: Punt[] = dp >= 0 === dq >= 0 ? [] : [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]];
    return dq >= 0 ? [...snede, q] : snede;
  });
}

/** Het stuk van een bol gat dat binnen een omtrek ligt, of null als er bijna niets van overblijft. */
export function knipGat(gat: readonly Punt[], omtrek: readonly Punt[], min = MIN_M2): Punt[] | null {
  const kant = Math.sign(maat(gat));
  const rest = gat.reduce<readonly Punt[]>((over, a, i) => snijHalf(over, a, gat[(i + 1) % gat.length]!, kant), omtrek);
  if (rest.length < 3 || Math.abs(maat(rest)) < min) return null;
  const midden = middenVan(rest);
  return rest.map(([x, z]): Punt => [midden[0] + (x - midden[0]) * BINNEN, midden[1] + (z - midden[1]) * BINNEN]);
}

/** Twee trappen naast elkaar hebben openingen die elkaar overlappen. Dan schuift de rand van de tweede op, met een randje ertussen. */
function haalUitElkaar(gaten: readonly (readonly Punt[])[]): Punt[][] {
  return gaten.reduce<Punt[][]>((klaar, gat) => {
    const rest = klaar.reduce<readonly Punt[]>((over, ander) => {
      if (over.length < 3 || !knipGat(ander, over, 0.001)) return over;
      const [midden, kant] = [middenVan(over), Math.sign(maat(ander))];
      const randen = ander.map((a, i) => {
        const b = ander[(i + 1) % ander.length]!;
        const lang = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        // Naar buiten, weg van de andere opening.
        const [nx, nz] = [((b[1] - a[1]) / lang) * kant, (-(b[0] - a[0]) / lang) * kant];
        const los = ([x, z]: Punt): Punt => [x + nx * TUSSEN_M, z + nz * TUSSEN_M];
        return { a: los(a), b: los(b), buiten: (midden[0] - a[0]) * nx + (midden[1] - a[1]) * nz };
      });
      const { a, b } = randen.toSorted((p, q) => q.buiten - p.buiten)[0]!;
      return snijHalf(over, a, b, -kant);
    }, gat);
    return rest.length < 3 || Math.abs(maat(rest)) < MIN_M2 ? klaar : [...klaar, [...rest]];
  }, []);
}

/**
 * Openingen om uit het perron te snijden. Een trap steekt vaak net over de rand; dan snijden we het stuk uit dat er wel op ligt, anders
 * loop je onder een dichte vloer. Andere openingen aan de rand zijn stroken langs het spoor: daar blijft het perron zoals op de kaart.
 */
export function kiesGaten(omtrek: readonly Punt[], gaten: readonly (readonly Punt[])[], isTrap: (midden: Punt) => boolean): Punt[][] {
  return haalUitElkaar(gaten.flatMap((gat): Punt[][] => {
    if (gat.every((punt) => ligtBinnen(punt, omtrek))) return [[...gat]];
    const stuk = isTrap(middenVan(gat)) ? knipGat(gat, omtrek) : null;
    return stuk ? [stuk] : [];
  }));
}

const op = (p: Punt, q: Punt, t: number): Punt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

/** Laat van een streep alleen de stukjes over die mogen. */
export function onderbreek([a, b, c, d]: Vierkant, mag: (stukje: Vierkant) => boolean): Vierkant[] {
  const delen = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STUK_M));
  const stuk = (van: number, tot: number): Vierkant =>
    [op(a, b, van / delen), op(a, b, tot / delen), op(d, c, tot / delen), op(d, c, van / delen)];
  const uit: Vierkant[] = [];
  let begin = 0;
  for (let i = 0; i <= delen; i++) {
    if (i < delen && mag(stuk(i, i + 1))) continue;
    if (i > begin) uit.push(stuk(begin, i));
    begin = i + 1;
  }
  return uit;
}

/** Ligt een deel van dit stukje streep boven een opening? */
export function raaktGat([a, b, c, d]: Vierkant, gaten: readonly (readonly Punt[])[]): boolean {
  const punten = [0.001, 0.5, 0.999].flatMap((t) => [0, 0.5, 1].map((dwars) => op(op(a, b, t), op(d, c, t), dwars)));
  return gaten.some((gat) => punten.some((punt) => ligtBinnen(punt, gat)));
}

/** Onderbreekt een streep op de vloer waar een opening is. */
export const streepNaast = (hoeken: Vierkant, gaten: readonly (readonly Punt[])[]): Vierkant[] =>
  onderbreek(hoeken, (stukje) => !raaktGat(stukje, gaten));
