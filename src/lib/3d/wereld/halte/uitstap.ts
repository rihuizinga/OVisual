import type { Treinwereld } from '@/lib/3d/trein/treinwereld';
import type { Navigatie, Plaats, Stand } from '../typen';

/** Zo ver loop je langs het perron door: dan ben je van de deur weg, en staat de camera achter je in plaats van in de trein. */
const DOOR_M = [3.5, 2.5];
/** En zoveel verder van de rand. */
const VAN_DE_RAND_M = 0.6;
/** Een omweg om iets heen mag, maar niet om het hele perron. */
const OMWEG = 1.5;

type Baan = Pick<Treinwereld, 'naarTrein' | 'naarWereld'>;

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

function lengte(route: readonly Plaats[]): number {
  return route.slice(1).reduce((som, plek, i) => som + ver(plek, route[i]!), 0);
}

/**
 * Waar je na het uitstappen staat: een paar stappen verder langs het perron, met je blik langs de trein. Het liefst in de richting van
 * de dichtstbijzijnde trap. Is daar nergens plek, dan blijf je bij de deur (`buiten`).
 */
export function opPerron(
  trein: Baan, buiten: Stand, kaart: Pick<Navigatie, 'vloerBij' | 'route'>, trappen: readonly Plaats[],
): Stand {
  const { langs, opzij, hoogte } = trein.naarTrein(buiten);
  const opHoogte = trappen.filter(({ y }) => Math.abs(y - buiten.y) < 1);
  const totTrap = (plek: Plaats) => Math.min(...opHoogte.map((trap) => ver(trap, plek)), Infinity);
  for (const door of DOOR_M) {
    const [voor, achter] = [door, -door].map((stuk) =>
      trein.naarWereld({ langs: langs + stuk, opzij: opzij + Math.sign(opzij) * VAN_DE_RAND_M, hoogte })) as [Plaats, Plaats];
    for (const plek of totTrap(achter) < totTrap(voor) ? [achter, voor] : [voor, achter]) {
      if (kaart.vloerBij(plek)?.soort !== 'perron') continue;
      const route = kaart.route(buiten, plek);
      if (route && lengte(route) < door * OMWEG) return { ...plek, hoek: Math.atan2(plek.x - buiten.x, buiten.z - plek.z) };
    }
  }
  return buiten;
}

interface Opzet {
  navigatie: Pick<Navigatie, 'vloerBij' | 'route'>;
  trappen?: readonly Plaats[];
}

/** Voor de trein waar je nu in bent; zonder trein blijft het de plek bij de deur. */
export const maakUitstap = (mijn: () => Baan | undefined, { navigatie, trappen = [] }: Opzet) => (buiten: Stand): Stand => {
  const trein = mijn();
  return trein ? opPerron(trein, buiten, navigatie, trappen) : buiten;
};
