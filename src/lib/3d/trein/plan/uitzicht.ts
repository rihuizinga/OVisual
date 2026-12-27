import { HOOFD_LEUNT, OOGHOOGTE_ZITTEND_M } from '../../wereld/bouw/raamblik';
import type { Dwarswand, Omtrek, Raam, Stoelplek } from './typen';

/** Verder naar voren zie je vooral de rugleuning voor je. */
const VOORUIT_M = 2.2;
/** Zoveel mag een raam boven of onder je ogen zitten. */
const SCHEEF_M = 0.45;
/** Zo ver kijk je binnen de rand van het raam. */
const RAND_M = 0.12;
/** Zover draai je het liefst van recht vooruit naar het raam: dan zie je de stoel voor je net niet. */
const LIEFST = 1.2;
/** Schuiner naar voren vult de stoel voor je het beeld. Naar achteren kan alleen aan het raam: anders zit er een leuning voor. */
const [VOORSTE, ACHTERSTE, ACHTERSTE_AAN_GANG, STAP] = [0.7, 1.85, 1.3, 0.05];
/** Een staande telefoon toont ongeveer zoveel naar elke kant. Zoveel stralen bekijken we. */
const [HALF_BEELD, STRALEN] = [0.25, 8];
/** Wat een radiaal verder draaien en een meter scheef kijken kosten, tegenover een beeld vol raam. */
const [DRAAIT_KOST, SCHEEF_KOST] = [0.3, 0.5];
/** Met minder raam in beeld kijk je liever de wagon in. */
const MINST_RAAM = 0.4;
/** Stoelen die verder van het midden staan, staan aan het raam. */
const AAN_RAAM_M = 0.9;

/** Waar iemand op een stoel naar buiten kijkt, in treinmeters. */
export interface Uitzicht {
  langs: number;
  opzij: number;
  hoogte: number;
  /** Zoveel lager begint het glas. */
  diep: number;
}

interface Bak {
  ramen: readonly Raam[];
  dwarswanden: readonly Dwarswand[];
}

/**
 * De plek in het raam waar je heen kijkt: zo gedraaid dat je beeld vol raam is en niet vol wand, met zo weinig mogelijk draaien.
 * Niets als er alleen wand is, als een tussenwand ervoor staat, en voor een klapstoel die dwars in de trein staat.
 */
export function kiesUitzicht(stoel: Stoelplek, { ramen, dwarswanden }: Bak, omtrek: Omtrek): Uitzicht | null {
  const { langs, opzij, hoogte, kijk: [richting] } = stoel;
  if (richting === 0) return null;
  const oog = hoogte + OOGHOOGTE_ZITTEND_M;
  const kant = Math.sign(opzij);
  const naarWand = omtrek.breedte(langs, oog) - Math.abs(opzij) + HOOFD_LEUNT.naarGangpad;
  const wand = (tot: number) => dwarswanden.some((een) =>
    !een.glas && (een.langs - langs) * richting > 0 && (tot - een.langs) * richting > 0
    && een.onder < oog && een.boven > oog && een.links < kant * 1.2 && een.rechts > kant * 1.2);
  const doelIn = ({ onder, boven }: Raam) => Math.max(onder + RAND_M, Math.min(boven - RAND_M, oog));
  const goed = ramen.filter((raam) => Math.abs(doelIn(raam) - oog) <= SCHEEF_M);
  /** Waar je blik de wand raakt, en het raam dat daar zit. */
  const raak = (hoek: number) => {
    const plek = langs + richting * (HOOFD_LEUNT.voorover + naarWand / Math.tan(hoek));
    return { plek, raam: goed.find(({ van, tot }) => plek > van && plek < tot) };
  };
  const inBeeld = (midden: number) => {
    const stralen = Array.from({ length: STRALEN + 1 }, (_, i) => raak(midden + (i / STRALEN - 0.5) * 2 * HALF_BEELD));
    return stralen.filter(({ raam }) => raam).length / stralen.length;
  };
  let beste: { uitzicht: Uitzicht; score: number } | null = null;
  const achterste = Math.abs(opzij) > AAN_RAAM_M ? ACHTERSTE : ACHTERSTE_AAN_GANG;
  for (let hoek = VOORSTE; hoek <= achterste + STAP / 2; hoek += STAP) {
    const { plek, raam } = raak(hoek);
    if (!raam || (plek - langs) * richting > VOORUIT_M || wand(plek)) continue;
    const [doel, deel] = [doelIn(raam), inBeeld(hoek)];
    const score = deel - Math.abs(hoek - LIEFST) * DRAAIT_KOST - Math.abs(doel - oog) * SCHEEF_KOST;
    if (deel < MINST_RAAM || (beste && beste.score >= score)) continue;
    beste = { score, uitzicht: { langs: plek, hoogte: doel, diep: doel - raam.onder, opzij: kant * omtrek.breedte(plek, doel) } };
  }
  return beste && beste.uitzicht;
}
