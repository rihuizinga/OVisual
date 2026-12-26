import { expect, test } from 'vitest';
import { BOT, KNOKKELS, POLS } from '../../vorm/skelet';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';
import type { Drager } from './drager';

const mens: Drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, zijtas: true, ruim: 0.04, inHand: 'niets' };
const uit = new Float32Array(600);
const SEC = 1 / 60;

/** Schuift mee met de heup: van binnen naar buiten, van onder naar boven en van voor naar achter. */
const TAS = [[0.21, 0.31], [0.83, 1.035], [0.03, 0.25]] as const;
const MIDDEN = [0.25, 0.93, 0.135] as const;

/** Hoeveel beelden de hand of pols in de tas zit. */
function geraakt(tempo: number, gebaar: Personagehouding['gebaar'], eigen: number): number {
  const beweger = maakBeweger(eigen);
  let raak = 0;
  for (let t = 0, z = 0; t < 4; t += SEC, z -= tempo * SEC) {
    beweger.beweeg({ x: 0, y: 0, z, hoek: 0, gebaar, snelheid: tempo }, SEC, mens, uit, 0);
    if (t < 1) continue;
    const tas = [...plekVan(BOT.bekken, ...MIDDEN)];
    const binnen = [POLS, KNOKKELS].some((punt) => {
      const hier = [...plekVan(BOT.handR, ...(punt as [number, number, number]))];
      return TAS.every(([van, tot], k) => {
        const plek = hier[k]! - tas[k]! + MIDDEN[k]!;
        return plek > van && plek < tot;
      });
    });
    if (binnen) raak++;
  }
  return raak;
}

test.each([['staan', 0, 'staan'], ['wachten', 0, 'wachten'], ['lopen', 1.3, 'lopen'], ['rennen', 7, 'lopen']] as const)(
  '%s: de rechterhand gaat niet door de tas op de heup',
  (_, tempo, gebaar) => {
    for (const eigen of [0.05, 0.25, 0.42, 0.58, 0.75, 0.92]) expect(geraakt(tempo, gebaar, eigen), `${eigen}`).toBe(0);
  },
);
