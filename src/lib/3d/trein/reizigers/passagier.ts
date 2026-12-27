import type { Personagehouding } from '../../personage/beweging/beweger';
import type { Uiterlijk } from '../../personage/uiterlijk';
import type { Aandacht } from '../../reizigers/typen';
import type { Plaats } from '../../wereld/typen';

/** Iemand op een stoel in de trein, zoals de rest van de wereld die kent. Blijft dezelfde persoon, ook op het volgende station. */
export interface Passagier {
  /** Hoort bij deze rit en deze stoel. */
  nummer: number;
  uiterlijk: Uiterlijk;
  /** In de wereld; `y` is de vloer. */
  houding: Personagehouding;
  /** Plek in het gangpad naast de stoel. */
  gang: Plaats;
  maat: Passagier | null;
  /** Wordt deze persoon aangesproken? Dan kijkt die op en laat liggen wat die deed. */
  aandacht: () => Aandacht | null;
  /** Zolang de conducteur ervoor staat: wat iemand daarbij doet. */
  controle?: Partial<Personagehouding> | null;
  /** Werkt in de trein, en is dus geen reiziger. */
  dienst?: 'conducteur';
}

const RITTEN = 1_000;

export function maakPassagier(zaad: number, stoel: number, uiterlijk: Uiterlijk): Passagier {
  const nul = { x: 0, y: 0, z: 0 };
  return {
    nummer: (zaad % 1_000_000) * RITTEN + stoel, uiterlijk, maat: null, gang: nul, aandacht: () => null,
    houding: { ...nul, hoek: 0, gebaar: 'zitten', zit: true, snelheid: 0 },
  };
}
