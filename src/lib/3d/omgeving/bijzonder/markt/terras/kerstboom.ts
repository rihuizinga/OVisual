import { BLAD, CORTEN, GOUD, HOUT, LAMP } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { schijfster } from '../vorm/sieraad';
import type { Plek3 } from '../vorm/typen';
import { opPlek, plaatje, veelhoek, zuil } from '../vorm/vormen';
import { KERSTBOOM } from './maten';

const KRANSEN = 24;
const ONDER_M = 1.5;

/** Eén hangende tak: breed in het midden, met een nerf die hoger ligt dan de randen. */
function tak(m: Metselaar, lang: number, dik: number, breed: number) {
  const [stam, punt]: Plek3[] = [[0, dik * 1.5, 0], [0, -lang * 0.2, lang]];
  const [links, rechts]: Plek3[] = [[-lang * 0.27 * breed, -dik * 0.2, lang * 0.55], [lang * 0.27 * breed, -dik * 0.2, lang * 0.55]];
  const nerf: Plek3 = [0, dik * 0.55, lang * 0.55];
  m.vlak([stam!, links!, nerf], BLAD);
  m.vlak([stam!, nerf, rechts!], BLAD);
  m.vlak([links!, punt!, nerf], BLAD);
  m.vlak([nerf, punt!, rechts!], BLAD);
  m.vlak([stam!, rechts!, punt!, links!], BLAD, [[0, 1, 3], [1, 2, 3]]);
}

/** Losse takken van onder naar boven, steeds korter. */
function kransen(m: Metselaar, hoog: number, grof: 1 | 2) {
  for (let i = 0; i < KRANSEN; i += grof) {
    const deel = i / KRANSEN;
    const y = ONDER_M + 0.35 + deel * (hoog - ONDER_M - 0.7);
    const lang = 0.35 + 2.75 * (1 - deel);
    const takken = Math.round((6 + 8 * (1 - deel)) / grof);
    for (let k = 0; k < takken; k++) {
      const maat = lang * (0.88 + 0.14 * Math.sin(i * 5.3 + k * 2.7));
      m.in(opPlek(0, y, 0, i * 37 + (k * 360) / takken), () => {
        tak(m, maat, 0.4 * grof, grof);
        if ((i / grof + k) % 2) return;
        m.in(opPlek(0, 0.02 - maat * 0.2, maat), () => {
          if (grof === 2) plaatje(m, 0, 0.055, 0, 0.11, 0, LAMP);
          else m.rond([[0.005, 0], [0.055, 0.055], [0.005, 0.11]], 3, LAMP);
        });
      });
    }
  }
}

/** Grote verlichte spar op het plein, met een lampje op de punt van elke tweede tak. */
export function bouwKerstboom(m: Metselaar, { x, z, hoog }: { x: number; z: number; hoog: number } = KERSTBOOM) {
  m.in(opPlek(x, 0, z), () => {
    zuil(m, veelhoek(8, 1.15), 0, 0.7, CORTEN);
    zuil(m, veelhoek(6, 0.2), 0.7, 2, HOUT, { dek: null });
    m.rond([[0.1, ONDER_M], [1.7, ONDER_M + 0.3], [0.02, hoog]], 9, BLAD);
    // Van ver half zo veel kransen met half zo veel takken, die twee keer zo breed zijn.
    m.laag('ver', () => kransen(m, hoog, 2));
    m.laag('klein', () => kransen(m, hoog, 1));
    m.in(opPlek(0, hoog - 0.15, 0), () => schijfster(m, 0.55, GOUD));
  });
}
