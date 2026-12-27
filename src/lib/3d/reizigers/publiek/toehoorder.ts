import type { Toehoorder } from '../../publiek/typen';
import type { Plaats, Stand } from '../../wereld/typen';
import { laatGaan } from '../gang/aandacht';
import { isSamen } from '../gang/gezelschap';
import { begin, type Loopwereld } from '../gang/lopen';
import type { Aandacht, Reiziger, Stap } from '../typen';

/** Bij minder beweging gaan de handen maar een klein stukje open. */
const RUSTIG = 0.3;

interface Opzet {
  wereld: Loopwereld;
  /** Gaat er zo een trein die deze persoon moet halen? Dat gaat altijd voor. */
  moetWeg: (r: Reiziger) => boolean;
  rustig: boolean;
  /** Met wie die meeloopt: gaat die weg, dan gaat deze persoon mee. */
  bij?: Toehoorder;
}

/** Met een beker koffie of een stok gaat dat niet. */
export const kanKlappen = ({ uiterlijk: { accessoires: { inHand, stok } } }: Reiziger) => inHand !== 'koffie' && !stok;

/** Laat een reiziger luisteren en klappen. Met `sta` loopt die eerst naar die plek; zonder blijft die waar die is. */
export function maakToehoorder(r: Reiziger, naar: Plaats, sta: Stand | null, { wereld, moetWeg, rustig, bij }: Opzet): Toehoorder {
  const { wie } = r;
  let eigen: Aandacht | null = null;
  /** Bleef onderweg staan om te klappen. */
  let [klaar, bleefStaan] = [false, false];
  const stap: Stap | null = sta && {
    naam: 'luistert naar muziek', gebied: wereld.wegwijzer.gebiedVan(sta) ?? '', doel: sta, duur: Infinity, gebaren: ['luisteren'],
  };
  if (stap) begin(r, stap, wereld);

  /** Een groepje gaat pas luisteren als iedereen er is. */
  const isEr = () => (bij ? bij.stand() === 'luistert' : r.fase === 'is er' && (!r.gezelschap || r.zit > 0 || isSamen(r.gezelschap)));

  function gaVerder() {
    if (r.wie === wie) {
      if (eigen && r.aandacht === eigen) laatGaan([r]);
      r.houding.klap = undefined;
    }
    [eigen, klaar] = [null, true];
    if (!stap || r.wie !== wie || r.stap !== stap) return;
    // Hierna kiest iemand gewoon weer wat die van plan was.
    if (r.fase === 'is er') r.nog = 0;
    else r.stap = null;
  }

  /** Is iemand intussen iets anders gaan doen, zoals naar de trein gaan of met jou praten? */
  const isWeg = () =>
    klaar || bij?.stand() === 'weg' || !r.aanwezig || r.wie !== wie
    || r.rit !== null || r.zwart !== null || r.aandacht !== eigen || (stap && r.stap !== stap);

  return {
    wie,
    plek: () => r.houding,
    kanKlappen: kanKlappen(r),
    stand() {
      if (isWeg() || moetWeg(r)) {
        gaVerder();
        return 'weg';
      }
      return eigen || isEr() ? 'luistert' : 'komt';
    },
    toon(gezicht, open) {
      // Wie nog loopt, blijft pas staan als die gaat klappen, en loopt daarna verder.
      if (open === null && bleefStaan) {
        laatGaan([r]);
        [eigen, bleefStaan] = [null, false];
      }
      if (!eigen && !isEr()) {
        if (open === null) return;
        bleefStaan = true;
      }
      r.aandacht = eigen ??= { voor: naar, gebaar: 'luisteren', gezicht };
      Object.assign(eigen, { gezicht, gebaar: open === null ? 'luisteren' : 'klappen' });
      r.houding.klap = open === null ? undefined : open * (rustig ? RUSTIG : 1);
    },
    laatGaan: gaVerder,
  };
}
