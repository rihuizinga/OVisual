import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import type { Winkelpand } from '../../winkels/pand';
import type { Inrichting, Zaak } from '../../winkels/zaak';
import type { Halplan, Vak } from '../halplan';
import { pandvak, raakt } from './ingangen';

/** Zo ver mag een zaak schuiven om naast een trap of een andere zaak te passen. */
const SCHUIF_M = 8;
const STAP_M = 1;
/** Zoveel ruimte blijft er voor de deur vrij. */
const VOOR_DEUR_M = 3;
/** Verder dan dit van de plek uit de bron noemen we de plek geschat. */
const PRECIES_M = 4;
/** Zo ver aan weerszijden van het midden blijft de loopstraat vrij; alleen een kiosk mag er staan. */
const LOOPSTRAAT_M = 6.5;
/** Zoveel meter omlopen is het ons waard om een zaak naar de loopstraat te laten kijken. */
const VERKEERDE_KANT_M = 5;
const KLEINER_M = 2;

/** Breedte en diepte die we proberen, van ruim naar klein. De bron geeft alleen een punt. */
const MATEN: Partial<Record<Inrichting, readonly (readonly [number, number])[]>> = {
  supermarkt: [[12, 7], [10, 6.6], [8, 6]],
  kiosk: [[6, 5], [5, 4.4]],
  automatiek: [[5, 2.5], [4, 2]],
};
const GEWOON: readonly (readonly [number, number])[] = [[9, 6.6], [7.5, 6], [6, 5]];

export interface Winkelwens {
  zaak: Zaak;
  /** Plek uit de bron, in het stelsel van het station. */
  plek: Punt;
  /** Kant waar de zaak het liefst naar kijkt; anders naar de loopstraat. */
  kijkt?: number;
}

export interface Geplaatst {
  zaak: Zaak;
  pand: Winkelpand;
}

interface Kans extends Geplaatst {
  kosten: number;
  lijf: Vak;
  stoep: Vak;
}

const binnen = ([v0, u0, v1, u1]: Vak, { v, u }: Halplan) => v0 >= v[0] && v1 <= v[1] && u0 >= u[0] && u1 <= u[1];

/** Alle manieren om een zaak rond zijn plek neer te zetten, de beste eerst. */
function kansen(plaats: Bouwplaats, hal: Halplan, loopstraat: number, { zaak, plek: [pv, pu], kijkt }: Winkelwens): Kans[] {
  const uit: Kans[] = [];
  const goed = kijkt ?? (pu < loopstraat ? 180 : 0);
  const maten = MATEN[zaak.inrichting] ?? GEWOON;
  for (const graden of new Set([goed, 90, 270])) {
    const hoek = (graden * Math.PI) / 180;
    maten.forEach(([breed, diep], maat) => {
      for (let dv = -SCHUIF_M; dv <= SCHUIF_M; dv += STAP_M) {
        for (let du = -SCHUIF_M; du <= SCHUIF_M; du += STAP_M) {
          // Het punt uit de bron is het midden van de zaak, het pand rekent vanaf het midden van de voorkant.
          const [v, u] = [pv + dv + (Math.sin(hoek) * diep) / 2, pu + du - (Math.cos(hoek) * diep) / 2];
          const pand: Winkelpand = { laag: 'boven', v, u, y: hal.y, graden, breed, diep, hoog: 3.1, vloer: 'hal' };
          const lijf = pandvak(plaats, pand, 0, diep + 0.1);
          if (!binnen(lijf, hal)) continue;
          const kosten = Math.hypot(dv, du) + (graden === goed ? 0 : VERKEERDE_KANT_M) + maat * KLEINER_M;
          uit.push({ zaak, pand, kosten, lijf, stoep: pandvak(plaats, pand, -VOOR_DEUR_M, 0) });
        }
      }
    });
  }
  return uit.toSorted((a, b) => a.kosten - b.kosten);
}

/**
 * Geeft elke zaak een pand zo dicht mogelijk bij zijn echte plek. De bron kent alleen een punt: maat, richting en de laatste meters
 * zijn een schatting. Wat niet past, komt terug in `over`: we zetten geen zaak neer op een plek die niet klopt.
 */
export function* plaatsZaken(plaats: Bouwplaats, hal: Halplan, wensen: readonly Winkelwens[], bezet: readonly Vak[], loopstraat: number) {
  const klaar: Kans[] = [];
  const over: string[] = [];
  const straat: Vak = [hal.v[0], loopstraat - LOOPSTRAAT_M, hal.v[1], loopstraat + LOOPSTRAAT_M];
  for (const wens of wensen) {
    const dicht = wens.zaak.inrichting === 'kiosk' ? bezet : [...bezet, straat];
    const past = kansen(plaats, hal, loopstraat, wens).find(({ lijf, stoep }) =>
      !dicht.some((vak) => raakt(vak, lijf)) && !bezet.some((vak) => raakt(vak, stoep))
      && !klaar.some((ander) => raakt(ander.lijf, lijf) || raakt(ander.lijf, stoep) || raakt(ander.stoep, lijf)));
    if (past) klaar.push(past);
    else over.push(wens.zaak.naam);
    yield;
  }
  const zaken = klaar.map(({ zaak, pand, kosten }): Geplaatst => ({ zaak: { ...zaak, geschat: kosten > PRECIES_M }, pand }));
  return { zaken, over, vakken: klaar.flatMap(({ lijf, stoep }) => [lijf, stoep]) };
}
