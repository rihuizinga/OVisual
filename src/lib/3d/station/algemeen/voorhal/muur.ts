import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import type { Vlaksoort } from '../../basis/materialen';

/** Raam of deur in een muur, in meters vanaf het begin van de muur. */
export interface Opening {
  van: number;
  tot: number;
  onder: number;
  boven: number;
  /** Ruit erin; een deur blijft open. */
  ruit?: 'glas' | 'matglas';
}

export interface Muur {
  van: Punt;
  tot: Punt;
  y: number;
  hoog: number;
  openingen: readonly Opening[];
}

const HALF_M = 0.12;

export const lengteVan = ({ van, tot }: Pick<Muur, 'van' | 'tot'>) => Math.hypot(tot[0] - van[0], tot[1] - van[1]);

/** Rechte muur met ramen en deuren. Alleen een deur laat je door; de openingen staan op volgorde en overlappen niet. */
export function zetMuur(plaats: Bouwplaats, soort: Vlaksoort, muur: Muur) {
  const { van: a, tot: b, y, hoog, openingen } = muur;
  const lengte = lengteVan(muur);
  const [rv, ru] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
  const op = (m: number, opzij = 0): Punt => [a[0] + rv * m - ru * opzij, a[1] + ru * m + rv * opzij];
  const vlak = plaats.vlak(soort);
  const dicht = (van: number, tot: number, onder = 0, boven = hoog) => {
    if (tot - van > 0.01 && boven - onder > 0.01) vlak.wand([op(van), op(tot)], y + onder, y + boven, { onder: 1 });
  };
  const blokkeer = (van: number, tot: number) => {
    if (tot - van > 0.05) plaats.hindernis([op(van, -HALF_M), op(tot, -HALF_M), op(tot, HALF_M), op(van, HALF_M)], y, y + hoog);
  };
  let [stuk, vrij] = [0, 0];
  for (const { van, tot, onder, boven, ruit } of openingen) {
    dicht(stuk, van);
    dicht(van, tot, 0, onder);
    dicht(van, tot, boven);
    if (ruit) plaats.vlak(ruit).wand([op(van), op(tot)], y + onder, y + boven);
    else {
      blokkeer(vrij, van);
      vrij = tot;
    }
    stuk = tot;
  }
  dicht(stuk, lengte);
  blokkeer(vrij, lengte);
}
