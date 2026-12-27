import type { Openingstijd } from '@/services/ov/types';
import type { Gemeentehal } from '../../typen';
import type { Stelsel } from '../../basis/stelsel';
import { type Beurt, BEMAND } from './beurt';
import { BALIESTOELEN, balieWeg, langsBaan, ONTVANGST, OPENING_BLAD, type Stand, vanaf, VOOR_BALIE_M } from './indeling';
import { GLAS, NAAD, NOORD, ZAK, ZUID } from './plan';

/** Gewone kantoortijd. De echte tijden zijn niet bevestigd: zeg er in de app dus niets over. */
export const KANTOORTIJD: readonly Openingstijd[] = [1, 2, 3, 4, 5].map((dag) => ({ dag, van: '09:00', tot: '17:00', volgendeDag: false }));

/** Zo ver achter het werkblad zit of staat een medewerker. Geschat. */
export const ACHTER_M = 0.75;
/** Bij de ontvangst staan geen stoelen: daar sta je vlak voor het blad. */
const VOOR_ONTVANGST_M = 1;

/** Waar de medewerkers van de gemeente werken, voor wie ze neerzet. */
export function maakWerkplekken(
  stelsel: Stelsel, beurt: Pick<Beurt, 'balie' | 'stand'>, { open, staatEr }: Pick<Gemeentehal, 'open' | 'staatEr'>,
): Gemeentehal {
  /** `ver` meter voor het blad; `om` kijkt naar het blad toe. */
  const plek = (stand: Stand, ver: number, om: 1 | -1) => {
    const [x, z] = stelsel.naarWereld(...vanaf(stand, 0, ver));
    return { x, y: ZAK, z, hoek: stelsel.hoek(Math.atan2(stand.voor[0] * om, -stand.voor[1] * om)) };
  };
  const west = Math.min(...GLAS.map(([v]) => v));
  return {
    open, staatEr,
    blad: OPENING_BLAD,
    balies: BEMAND.map((nummer) => {
      const stand = langsBaan(balieWeg(nummer));
      const stoelen = BALIESTOELEN.map(({ id }) => id).filter((id) => id.startsWith(`gemeente-balie-${nummer}-`));
      return { nummer, stoelen, zit: plek(stand, -ACHTER_M, 1), loket: plek(stand, VOOR_BALIE_M, -1) };
    }),
    ontvangst: { sta: plek(ONTVANGST, -ACHTER_M, 1), loket: plek(ONTVANGST, VOOR_ONTVANGST_M, -1) },
    binnen({ x, y, z }) {
      const [v, u] = stelsel.naarLokaal([x, z]);
      return Math.abs(y - ZAK) < 0.5 && v > west && v < NAAD.v && u > NOORD && u < ZUID;
    },
    jouwBeurt() {
      const balie = beurt.balie();
      return balie === null ? null : { balie, praat: beurt.stand() === 'antwoord' };
    },
  };
}
