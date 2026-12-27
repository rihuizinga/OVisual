import { KERKSTEEN as LICHTE_STEEN } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { strook } from '../vorm/sieraad';
import type { Plek3, Punt2 } from '../vorm/typen';
import { blok, boog, opPlek, plaat } from '../vorm/vormen';

export interface Raammaat {
  /** Midden van het raam; zonder is dat het midden van de muur. */
  x?: number;
  y: number;
  breed: number;
  hoog: number;
}

/** Ring als één gesloten strook, met de naad onderaan. */
function ring(m: Metselaar, x: number, y: number, straal: number, dik: number, voor: number) {
  const punten = (r: number) => Array.from({ length: 12 }, (_, i): Plek3 => {
    const h = (i / 12) * 2 * Math.PI;
    return [x + Math.cos(h) * r, y + Math.sin(h) * r, voor];
  });
  const [uit, binnen] = [punten(straal), punten(straal - dik)];
  uit.forEach((punt, i) => {
    const j = (i + 1) % uit.length;
    m.vlak([punt, uit[j]!, binnen[j]!, binnen[i]!], LICHTE_STEEN);
  });
}

/**
 * Stenen maaswerk in een spitsboograam: staanders, een boogje boven elk licht en een ring in de kop. De verdeling is geschat.
 * `diep` is waar het glas ligt; alleen grote ramen (`dikte` waar) krijgen boogjes met zijkanten.
 */
export function maaswerk(m: Metselaar, { x = 0, y, breed, hoog }: Raammaat, diep: number, lichten: number, dikte = false) {
  const kop = y + hoog - breed * Math.sqrt(0.75) - breed * 0.1;
  const licht = breed / lichten;
  const staaf = Math.max(0.09, breed * 0.045);
  const voor = -diep + 0.14;
  m.in(opPlek(x, 0, 0), () => {
    for (let i = 0; i < lichten; i++) {
      const midden = -breed / 2 + (i + 0.5) * licht;
      if (i) blok(m, [midden - licht / 2 - staaf / 2, y, -diep], [midden - licht / 2 + staaf / 2, kop + staaf, voor + 0.02], LICHTE_STEEN);
      const top = boog(midden, kop, licht, licht * Math.sqrt(0.75), true, 4).slice(2);
      const rand: Punt2[] = [[midden + licht / 2, kop - 0.01], ...top.slice(1), [midden - licht / 2, kop - 0.01]];
      const vorm = strook(rand, -staaf);
      if (dikte) plaat(m, vorm, -diep, voor, LICHTE_STEEN);
      else plaat(m, vorm, voor, voor, LICHTE_STEEN);
    }
    ring(m, 0, kop + breed * 0.6, breed * 0.25, staaf, voor);
  });
}
