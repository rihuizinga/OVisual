import type { Pixels } from '../plan/lees';
import type { Treinvorm } from '../treinvorm';
import type { Rgb } from './kleurvlakken';

/** Dunnere lijnen dan dit, in bijna de kleur van hun omgeving, zijn luikjes die op deze schaal vegen worden. */
const LIJN = 2;
const BIJNA_GELIJK = 105;
/** Bij de neus is de omtrek gladgetrokken; de tekening steekt daar een paar punten boven uit. */
const [NEUS, SPELING] = [125, 3];
/** Het vlak met de wielen begint een stukje boven de vloer. */
const ONDER_VLOER = 4;

/** NS tekent draaistellen roestbruin; van dichtbij lijkt dat op modder. Dit maakt er donker staal van. */
export function ontroest({ width, height, data }: Pixels): Pixels {
  const uit = new Uint8ClampedArray(data);
  for (let i = 0; i < uit.length; i += 4) {
    const [r, g, b] = [uit[i]!, uit[i + 1]!, uit[i + 2]!];
    if (r > 115 || r < g || g < b || r - b < 8) continue;
    const grijs = 0.3 * r + 0.55 * g + 0.15 * b;
    uit.set([grijs * 0.86, grijs * 0.88, grijs * 0.92], i);
  }
  return { width, height, data: uit };
}

/** Haalt de bak zelf weg uit de tekening voor het dak: daar horen alleen kasten, antennes en de stroomafnemer. */
export function zonderBak({ width, height, data }: Pixels, { boven, vloer }: Treinvorm): Pixels {
  const uit = new Uint8ClampedArray(data);
  const plek = (x: number, y: number) => (y * width + x) * 4;
  const leeg = (i: number) => uit[i + 3]! < 128;
  const isLak = (i: number) => Math.max(uit[i]!, uit[i + 1]!, uit[i + 2]!) - Math.min(uit[i]!, uit[i + 1]!, uit[i + 2]!) > 40;
  for (let x = 0; x < width; x++) {
    const inNeus = Math.min(x, width - 1 - x) < NEUS;
    const dak = Math.round(boven[x]!) - (inNeus ? SPELING : 0);
    // Onder de vloer blijft alles staan: dat zijn de wielen.
    let y = Math.min(height, Math.round(vloer) - ONDER_VLOER) - 1;
    while (y >= 0 && (y >= dak || isLak(plek(x, y)))) uit[plek(x, y--) + 3] = 0;
    // De vage rand van de lak hoort er ook bij; een kast erboven niet.
    if (y >= 0 && (y === 0 || leeg(plek(x, y - 1)))) uit[plek(x, y) + 3] = 0;
  }
  return { width, height, data: uit };
}

/** Geel of blauw, geen grijs of zwart: grijze lijnen zijn deurranden en stangen, en die blijven. */
const isFel = (kleur: Rgb) => Math.max(...kleur) - Math.min(...kleur) > 60;

/** Laat lijntjes opgaan in hun omgeving als die bijna dezelfde kleur heeft. */
export function wisLijntjes(nummers: Uint16Array, width: number, kleuren: readonly Rgb[]) {
  const bron = nummers.slice();
  const lijkt = (a: number, b: number) => {
    const [een, ander] = [kleuren[a], kleuren[b]];
    // De kleuren staan op volgorde van grootte: een lijn is altijd de zeldzamere van de twee.
    if (b >= a || !een || !ander || !isFel(een) || !isFel(ander)) return false;
    return Math.hypot(een[0] - ander[0], een[1] - ander[1], een[2] - ander[2]) < BIJNA_GELIJK;
  };
  /** Loopt vanaf een punt één kant op tot de kleur verandert. */
  const rand = (plek: number, stap: number): readonly [aantal: number, buur: number] => {
    let k = 1;
    while (k <= LIJN && bron[plek + k * stap] === bron[plek]) k++;
    return [k, bron[plek + k * stap] ?? -1];
  };
  for (let plek = 0; plek < bron.length; plek++) {
    if (!kleuren[bron[plek]!]) continue;
    for (const stap of [width, 1]) {
      const [[op, boven], [neer, onder]] = [rand(plek, -stap), rand(plek, stap)];
      if (op + neer - 1 > LIJN) continue;
      const over = [boven, onder].find((buur) => lijkt(bron[plek]!, buur));
      if (over !== undefined) nummers[plek] = over;
    }
  }
}
