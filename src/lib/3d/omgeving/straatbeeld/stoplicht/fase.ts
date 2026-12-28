/** Zo lang duren groen, geel en alles rood, in seconden. De echte tijden zijn niet openbaar; deze zijn geschat. */
const [GROEN_S, GEEL_S, ROOD_S] = [12, 3, 2];
const HELFT_S = GROEN_S + GEEL_S + ROOD_S;
/** Kruispunten lopen niet gelijk. */
const VERSCHIL_S = 11;

export type Lichtkleur = 'rood' | 'geel' | 'groen';

/** Welke lamp brandt. Richtingen die elkaar kruisen (`beurt` 0 en 1) hebben nooit tegelijk groen of geel. */
export function kleurOp({ kruising, beurt, soort }: { kruising: number; beurt: 0 | 1; soort: 'auto' | 'voet' }, sec: number): Lichtkleur {
  const nu = (sec + kruising * VERSCHIL_S + beurt * HELFT_S) % (HELFT_S * 2);
  // Een voetgangerslicht heeft geen geel: het wordt eerder rood, zodat wie loopt nog kan oversteken.
  if (soort === 'voet') return nu < GROEN_S - GEEL_S ? 'groen' : 'rood';
  return nu < GROEN_S ? 'groen' : nu < GROEN_S + GEEL_S ? 'geel' : 'rood';
}
