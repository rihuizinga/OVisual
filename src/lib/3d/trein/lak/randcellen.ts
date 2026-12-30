import type { Kleurvlakken, Rgb } from './kleurvlakken';
import type { Punt, Randlijn } from './randlijnen';

/**
 * Zoveel vakjes per punt van de tekening, in beide richtingen. Met één zijn alle beelden van een trein vier keer zo klein, en mist
 * hoogstens een dun randje; dat is genoeg voor een telefoon.
 */
export type Fijnheid = 1 | 2;
export const FIJN: Fijnheid = 2;
/** Zover, in vakjes, kan een lijn van het midden van een vakje liggen; verder is het vakje egaal. */
export const REIK = 2;

/**
 * De lak in vakjes van ruim twee centimeter. Elk vakje kent de rechte lijn die erdoorheen loopt en de kleur aan weerszijden, zodat
 * een rand van dichtbij net zo scherp is als van ver. Per vakje vier getallen: het nummer van de kleur ervoor en erachter, en de
 * richting en de afstand van de lijn. Kleuren op nummer schelen de helft van het geheugen.
 */
export interface Randcellen {
  breed: number;
  hoog: number;
  vakjes: Uint8Array;
  /** Hooguit 256; `hoofdkleuren` bewaakt dat. */
  kleuren: readonly Rgb[];
}

/** Kleur die doorzichtig betekent, voor wielen en dakspullen. */
export const LEEG = [255, 0, 255] as const;

/** Verder van de lijn dan een halve diagonaal: het vakje ligt helemaal aan één kant. */
const EGAAL = 0.72;

/** Stukjes van hooguit acht punten, zodat een lange schuine lijn niet de halve tekening langsgaat. */
function* stukjes(punten: Punt[]): Generator<[Punt, Punt]> {
  for (let i = 1; i < punten.length; i++) {
    const [[ax, ay], [bx, by]] = [punten[i - 1]!, punten[i]!];
    const lang = Math.hypot(bx - ax, by - ay);
    if (lang < 1e-4) continue;
    const delen = Math.ceil(lang / 8);
    const op = (deel: number): Punt => [ax + ((bx - ax) * deel) / delen, ay + ((by - ay) * deel) / delen];
    for (let k = 0; k < delen; k++) yield [op(k), op(k + 1)];
  }
}

/** Een vakje als één getal van vier bytes. */
const pak = (voor: number, achter: number, hoek: number, afstand: number) => (voor | (achter << 8) | (hoek << 16) | (afstand << 24)) >>> 0;
/** Een vakje van één kleur, ver van elke lijn. */
const egaal = (nummer: number) => pak(nummer, nummer, 0, 255);

export function maakRandcellen({ width, height, nummers, kleuren }: Kleurvlakken, lijnen: Randlijn[], fijn = FIJN): Randcellen {
  const [breed, hoog] = [width * fijn, height * fijn];
  const vakjes = new Uint32Array(breed * hoog);
  for (let y = 0, i = 0; y < hoog; y++) {
    for (let x = 0; x < breed; x++, i++) {
      vakjes[i] = egaal(nummers[((y / fijn) | 0) * width + ((x / fijn) | 0)]!);
    }
  }
  const dichtst = new Float32Array(breed * hoog).fill(REIK);
  const schuin = new Float32Array(breed * hoog);

  function leg([van, naar]: [Punt, Punt], links: number, rechts: number) {
    const [ax, ay, bx, by] = [van[0] * fijn, van[1] * fijn, naar[0] * fijn, naar[1] * fijn];
    const lang = Math.hypot(bx - ax, by - ay);
    const [tx, ty] = [(bx - ax) / lang, (by - ay) / lang];
    // Richting naar rechts van de lijn; y loopt in de tekening omlaag, in de textuur omhoog.
    const hoek = Math.round((Math.atan2(-tx, -ty) * 128) / Math.PI) & 255;
    const grens = (a: number, b: number, eind: number) =>
      [Math.max(0, Math.floor(Math.min(a, b) - REIK)), Math.min(eind, Math.ceil(Math.max(a, b) + REIK))] as const;
    const [[x0, x1], [y0, y1]] = [grens(ax, bx, breed), grens(ay, by, hoog)];
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const [px, py] = [x + 0.5 - ax, y + 0.5 - ay];
        const langs = Math.max(0, Math.min(lang, px * tx + py * ty));
        const af = Math.hypot(px - langs * tx, py - langs * ty);
        const dwars = py * tx - px * ty;
        const i = y * breed + x;
        // Bij een knik zijn twee stukjes even ver; het stukje dat er het rechtst voor ligt weet welke kant het is.
        if (af > dichtst[i]! + 1e-4 || (af > dichtst[i]! - 1e-4 && Math.abs(dwars) <= schuin[i]!)) continue;
        dichtst[i] = af;
        schuin[i] = Math.abs(dwars);
        const afstand = Math.max(0, Math.min(255, Math.round((dwars / REIK / 2 + 0.5) * 255)));
        vakjes[i] = af > EGAAL ? egaal(dwars > 0 ? rechts : links) : pak(rechts, links, hoek, afstand);
      }
    }
  }
  for (const { punten, links, rechts } of lijnen) for (const stuk of stukjes(punten)) leg(stuk, links, rechts);
  return { breed, hoog, vakjes: new Uint8Array(vakjes.buffer), kleuren };
}

/** Eén kleur per punt van de tekening, voor wie ver weg staat: het gemiddelde van de vakjes. Doorzichtig telt niet mee in de kleur. */
export function maakVerteBeeld(
  { breed, hoog, vakjes, kleuren }: Randcellen, fijn = FIJN,
): { breed: number; hoog: number; data: Uint8Array } {
  const [b, h] = [breed / fijn, hoog / fijn];
  const data = new Uint8Array(b * h * 4);
  const som = [0, 0, 0, 0];
  const tel = (nummer: number, deel: number) => {
    const kleur = kleuren[nummer]!;
    if (LEEG.every((een, k) => kleur[k] === een)) return;
    for (let k = 0; k < 3; k++) som[k]! += kleur[k]! * deel;
    som[3]! += deel;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < b; x++) {
      som.fill(0);
      for (let v = 0; v < fijn * fijn; v++) {
        const i = ((y * fijn + ((v / fijn) | 0)) * breed + x * fijn + (v % fijn)) * 4;
        const deel = Math.max(0, Math.min(1, (vakjes[i + 3]! / 255 - 0.5) * 2 * REIK + 0.5));
        tel(vakjes[i]!, deel);
        tel(vakjes[i + 1]!, 1 - deel);
      }
      const naar = (y * b + x) * 4;
      for (let k = 0; k < 3; k++) data[naar + k] = Math.round(som[k]! / Math.max(som[3]!, 1e-6));
      data[naar + 3] = Math.round((255 * som[3]!) / (fijn * fijn));
    }
  }
  return { breed: b, hoog: h, data };
}
