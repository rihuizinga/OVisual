import type { Dwarswand, Omtrek, Raam, Stoelplek } from './typen';

/** Ooghoogte van iemand die zit, boven de vloer. */
const OOG_M = 1.18;
/** Verder naar voren zie je vooral de rugleuning voor je. */
const VOORUIT_M = 2.2;
/** Vlak naast je hoofd kijk je niet prettig; zoveel raam moet er daarna nog over zijn. */
const [NAAST_M, BREED_M] = [0.15, 0.3];
/** Zoveel mag een raam boven of onder je ogen zitten. */
const SCHEEF_M = 0.45;
/** Zo ver kijk je binnen de rand van het raam. */
const RAND_M = 0.12;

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
 * Het midden van het raamdeel naast of schuin voor een stoel, aan de kant waar je zit en zo dicht mogelijk bij ooghoogte.
 * Niets als er alleen wand is, als een tussenwand ervoor staat, en voor een klapstoel die dwars in de trein staat.
 */
export function kiesUitzicht(stoel: Stoelplek, { ramen, dwarswanden }: Bak, omtrek: Omtrek): Uitzicht | null {
  const { langs, opzij, hoogte, kijk: [richting] } = stoel;
  if (richting === 0) return null;
  const oog = hoogte + OOG_M;
  const wand = (tot: number, kant: number) => dwarswanden.some((een) =>
    !een.glas && (een.langs - langs) * richting > 0 && (tot - een.langs) * richting > 0
    && een.onder < oog && een.boven > oog && een.links < kant * 1.2 && een.rechts > kant * 1.2);
  let beste: (Uitzicht & { straf: number }) | null = null;
  for (const { van, tot, onder, boven } of ramen) {
    // In meters vooruit, welke kant je ook op kijkt.
    const [eerst, laatst] = richting > 0 ? [van - langs, tot - langs] : [langs - tot, langs - van];
    const [begin, eind] = [Math.max(NAAST_M, eerst), Math.min(VOORUIT_M, laatst)];
    if (eind - begin < BREED_M) continue;
    const doel = Math.max(onder + RAND_M, Math.min(boven - RAND_M, oog));
    const [vooruit, scheef] = [(begin + eind) / 2, Math.abs(doel - oog)];
    const straf = vooruit + scheef * 3;
    if (scheef > SCHEEF_M || (beste && beste.straf <= straf)) continue;
    const plek = langs + vooruit * richting;
    const kant = Math.sign(opzij);
    if (wand(plek, kant)) continue;
    beste = { langs: plek, hoogte: doel, diep: doel - onder, opzij: kant * omtrek.breedte(plek, doel), straf };
  }
  return beste && { langs: beste.langs, opzij: beste.opzij, hoogte: beste.hoogte, diep: beste.diep };
}
