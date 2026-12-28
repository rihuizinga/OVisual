import { GEVELS, laatsteRij, RIJHOOGTE } from './maten';
import type { Kruin } from './kruinen';
import { DIEP_M, maakZet, meetWand, REGEL_M, STIJL_M } from './raster';
import { SOORT, type Balk, type Ruit } from './typen';

/** Boven zijn buren heeft een tree die smaller is dan dit geen raam meer: dan zie je de tegels erachter. */
const RAAM_VANAF = 0.7;
/** Een regel vlak onder de bovenrand laten we weg. */
const RUIM_M = 0.7;

interface Tree {
  van: number;
  tot: number;
  y: number;
}

export const tredenVan = ({ treden, eind }: Kruin): Tree[] =>
  treden.map(([van, y], i) => ({ van, tot: treden[i + 1]?.[0] ?? eind, y }));

/** Bouwt een getrapte bovenrand op de gevel: betegelde rand, stijlen en regels, ramen en een dicht blok erachter. */
export function zetKruin(kruin: Kruin, balken: Balk[], ruiten: Ruit[]) {
  const wand = GEVELS.find(({ naam }) => naam === kruin.gevel)!;
  const { breed, binnen } = meetWand(wand);
  const zet = maakZet(wand, balken);
  const eersteRij = laatsteRij(kruin.gevel) + 1;
  const voet = RIJHOOGTE[eersteRij]!;
  const alle = tredenVan(kruin);
  const stijl = (kolom: number, onder: number, boven: number, dik = DIEP_M) =>
    zet(kolom * breed, (onder + boven) / 2, dik / 2, [STIJL_M, boven - onder, dik]);

  alle.forEach(({ van, tot, y }, i) => {
    const [lang, midden] = [(tot - van) * breed, ((van + tot) / 2) * breed];
    const buren = [alle[i - 1]?.y ?? voet, alle[i + 1]?.y ?? voet];
    // De rand ligt op de tree en sluit aan op de rand die omhoog gaat.
    zet(midden, y - REGEL_M / 2, DIEP_M / 2, [lang + STIJL_M, REGEL_M, DIEP_M + 0.02]);
    stijl(van, Math.min(buren[0]!, y) - REGEL_M, Math.max(buren[0]!, y), DIEP_M + 0.01);
    for (let kolom = Math.ceil(van); kolom < tot; kolom++) stijl(kolom, voet, y);
    zet(midden, (voet + y) / 2 - 0.05, (DIEP_M + kruin.diep) / 2 + 0.02, [lang, y - voet - 0.1, kruin.diep - DIEP_M]);
    const glasTot = tot - van < RAAM_VANAF ? Math.min(y, Math.max(...buren)) : y;
    const [a, b] = [binnen(van * breed, DIEP_M), binnen(tot * breed, DIEP_M)];
    for (let rij = eersteRij; RIJHOOGTE[rij]! < y - 0.1; rij++) {
      const [onder, boven] = [RIJHOOGTE[rij]!, Math.min(RIJHOOGTE[rij + 1]!, glasTot)];
      if (RIJHOOGTE[rij + 1]! < y - RUIM_M) zet(midden, RIJHOOGTE[rij + 1]!, DIEP_M / 2, [lang, REGEL_M, DIEP_M - 0.02]);
      if (boven > onder) ruiten.push({ a, b, onder, boven, kolommen: [van, tot], rij, soort: SOORT.woning });
    }
  });
  const laatste = alle.at(-1)!;
  stijl(laatste.tot, voet - REGEL_M, laatste.y, DIEP_M + 0.01);
}
