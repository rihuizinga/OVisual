import { MATEN, plaatvorm, tekeningVan, VERVOLG } from './beeld/borden';
import type { Bord } from './typen';

/** Breedte en hoogte van een onderbord in meters. */
export const ONDERBORD_M = [0.56, 0.21] as const;
/** Ruimte onder het laagste bord: zo loop en fiets je eronderdoor. */
const ONDERKANT_M = 2.2;
const TUSSEN_M = 0.03;
/** Zo ver steekt de paal boven het hoogste bord uit. */
const TOP_M = 0.04;

export interface Plaat {
  soort: 'bord' | 'onderbord';
  naam: string;
  kijktNaar: number;
  /** Hoogte van het midden boven de stoep, in meters. */
  y: number;
}

const zoneVan = (beeld: string) => tekeningVan(beeld)?.zone;

/**
 * Hangt de borden van één paal op hun hoogte: wat dezelfde kant op kijkt onder elkaar, met elk onderbord onder zijn eigen bord.
 * Zoneborden onder elkaar zijn in het echt één wit bord; die sluiten op elkaar aan.
 */
export function hangOp(borden: readonly Bord[]): { platen: Plaat[]; top: number } {
  const platen: Plaat[] = [];
  let top = ONDERKANT_M;
  for (const kijktNaar of new Set(borden.map(([, kant]) => kant))) {
    let y = ONDERKANT_M;
    const hang = (soort: Plaat['soort'], naam: string, hoog: number, tussen = TUSSEN_M) => {
      platen.push({ soort, naam, kijktNaar, y: y + hoog / 2 });
      y += hoog + tussen;
    };
    // De lijst loopt van boven naar beneden; wij hangen van onder naar boven.
    const rij = borden.filter(([beeld, kant]) => kant === kijktNaar && tekeningVan(beeld));
    for (const [i, [beeld, , tekst]] of [...rij.entries()].reverse()) {
      const zone = zoneVan(beeld);
      const vast = i > 0 && zone !== undefined && zoneVan(rij[i - 1]![0]) === zone;
      const naam = vast ? `${beeld}${VERVOLG}` : beeld;
      if (tekst) hang('onderbord', tekst, ONDERBORD_M[1]);
      // Heeft het bord erboven een onderbord, dan zit dat ertussen.
      hang('bord', naam, MATEN[plaatvorm(tekeningVan(naam)!)][1], vast && !rij[i - 1]![2] ? 0 : TUSSEN_M);
    }
    top = Math.max(top, y - TUSSEN_M + TOP_M);
  }
  return { platen, top };
}
