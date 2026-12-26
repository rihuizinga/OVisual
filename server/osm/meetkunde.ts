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
