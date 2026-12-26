import type { Coordinaat } from '../../src/services/ov/types.ts';

export function binnen({ lat, lng }: Coordinaat, vlak: [number, number][]): boolean {
  let uitkomst = false;
  for (let i = 0, j = vlak.length - 1; i < vlak.length; j = i++) {
    const [[a, b], [c, d]] = [vlak[i]!, vlak[j]!];
    if (a > lat !== c > lat && lng < ((d - b) * (lat - a)) / (c - a) + b) uitkomst = !uitkomst;
  }
  return uitkomst;
}

const kant = (a: Coordinaat, b: Coordinaat, c: Coordinaat) =>
  Math.sign((b.lng - a.lng) * (c.lat - a.lat) - (b.lat - a.lat) * (c.lng - a.lng));

/** Of twee lijnen elkaar op de kaart kruisen. */
export function kruist(een: Coordinaat[], ander: Coordinaat[]): boolean {
  for (let i = 1; i < een.length; i++) {
    const [a, b] = [een[i - 1]!, een[i]!];
    for (let j = 1; j < ander.length; j++) {
      const [c, d] = [ander[j - 1]!, ander[j]!];
      if (kant(a, b, c) * kant(a, b, d) < 0 && kant(c, d, a) * kant(c, d, b) < 0) return true;
    }
  }
  return false;
}

type Meterpunt = readonly [number, number];

const zijde = (a: Meterpunt, b: Meterpunt, c: Meterpunt) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));

/** Als `kruist`, voor punten in meters. */
export function kruisen(een: readonly Meterpunt[], ander: readonly Meterpunt[]): boolean {
  for (let i = 1; i < een.length; i++) {
    const [a, b] = [een[i - 1]!, een[i]!];
    const [links, rechts, laag, hoog] = [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])];
    for (let j = 1; j < ander.length; j++) {
      const [c, d] = [ander[j - 1]!, ander[j]!];
      if (Math.max(c[0], d[0]) < links || Math.min(c[0], d[0]) > rechts) continue;
      if (Math.max(c[1], d[1]) < laag || Math.min(c[1], d[1]) > hoog) continue;
      if (zijde(a, b, c) * zijde(a, b, d) < 0 && zijde(c, d, a) * zijde(c, d, b) < 0) return true;
    }
  }
  return false;
}
