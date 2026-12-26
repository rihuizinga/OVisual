import type { Treinwereld } from '@/lib/3d/trein/treinwereld';
import type { Navigatie, Plaats, Stand } from '../typen';

/** Zo ver loop je langs het perron door: dan ben je van de deur weg, en staat de camera achter je in plaats van in de trein. */
const DOOR_M = [3.5, 2.5, 1.5];
/** En zoveel verder van de rand; staat er iets in de weg, dan een stukje verder. */
const VAN_DE_RAND_M = [0.6, 1.3];
/** Een omweg om iets heen mag, maar niet om het hele perron. */
const OMWEG = 1.5;

type Baan = Pick<Treinwereld, 'naarTrein' | 'naarWereld'>;

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

function lengte(route: readonly Plaats[]): number {
  return route.slice(1).reduce((som, plek, i) => som + ver(plek, route[i]!), 0);
}

const kijkt = (van: Plaats, naar: Plaats) => Math.atan2(naar.x - van.x, van.z - naar.z);

/**
 * Waar je na het uitstappen staat: een paar stappen verder langs het perron, met je blik langs de trein. Het liefst in de richting van
 * de dichtstbijzijnde trap. Is daar nergens plek, dan blijf je bij de deur (`buiten`), maar ook dan kijk je langs de trein.
 */
export function opPerron(
  trein: Baan, buiten: Stand, kaart: Pick<Navigatie, 'vloerBij' | 'route'>, trappen: readonly Plaats[],
): Stand {
  const { langs, opzij, hoogte } = trein.naarTrein(buiten);
  const naast = (stuk: number, rand: number) =>
    trein.naarWereld({ langs: langs + stuk, opzij: opzij + Math.sign(opzij) * rand, hoogte });
  const opHoogte = trappen.filter(({ y }) => Math.abs(y - buiten.y) < 1);
  const totTrap = (kant: number) => Math.min(...opHoogte.map((trap) => ver(trap, naast(kant * DOOR_M[0]!, 0))), Infinity);
  const kanten = totTrap(-1) < totTrap(1) ? [-1, 1] : [1, -1];
  for (const door of DOOR_M) for (const rand of VAN_DE_RAND_M) for (const kant of kanten) {
    const plek = naast(kant * door, rand);
    if (kaart.vloerBij(plek)?.soort !== 'perron') continue;
    const route = kaart.route(buiten, plek);
    if (route && lengte(route) < Math.hypot(door, rand) * OMWEG) return { ...plek, hoek: kijkt(naast(0, rand), plek) };
  }
  return { ...buiten, hoek: kijkt(buiten, naast(kanten[0]!, 0)) };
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
