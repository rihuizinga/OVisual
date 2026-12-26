import type { Speler } from '../speler';
import type { Bedienbaar, Navigatie, Plaats, Zitplek } from '../typen';
import { plat } from './kiesDing';

/** Zo dichtbij moet een stoel zijn, en zo ver ervoor ga je staan. */
const [DICHTBIJ_M, ERVOOR_M] = [2.5, 0.6];
/** Een zitting is 40 tot 50 centimeter hoog; de vloer ervoor zoeken we zoveel lager, zodat hij binnen één stap ligt. */
const ZIT_M = 0.3;
/** Zit er iemand zo dichtbij, dan is de stoel bezet. */
const BEZET_M = 0.45;
export const OPSTAAN = 'opstaan';

export type Stoel = Zitplek & { gang?: Plaats };

interface Opzet {
  stoelen: () => readonly Stoel[];
  mensen: () => readonly { houding: Plaats }[];
  speler: Pick<Speler, 'stand' | 'bezig' | 'stoel' | 'gaZitten' | 'staOp'>;
  navigatie: Navigatie;
}

/** Gaan zitten en weer opstaan, op elke stoel en bank. Je staat altijd op waar je vandaan kwam. */
export function maakZitten({ stoelen, mensen, speler, navigatie }: Opzet) {
  let naast: Plaats | null = null;
  const staOp = () => {
    if (naast) speler.staOp(naast);
    naast = null;
  };

  function plekErvoor({ x, y, z, hoek, gang }: Stoel): Plaats | null {
    const voor = gang ?? { x: x + Math.sin(hoek) * ERVOOR_M, y: y - ZIT_M, z: z - Math.cos(hoek) * ERVOOR_M };
    return navigatie.vloerBij(voor) ? voor : null;
  }

  function stoelding(stoel: Stoel): Bedienbaar[] {
    const voor = plekErvoor(stoel);
    if (!voor || mensen().some(({ houding }) => plat(houding, stoel) < BEZET_M)) return [];
    const { x, y, z, hoek, gang } = stoel;
    const doe = () => {
      naast = { ...speler.stand() };
      speler.gaZitten(stoel);
    };
    return [{
      id: `zit-${stoel.id}`, naam: 'Zitplaats', bereik: 0.9,
      plek: () => ({ x, y: y + 0.45, z }),
      sta: () => ({ ...voor, hoek }),
      // In de trein kwam je om te zitten, niet voor het tafeltje.
      eerst: () => gang !== undefined,
      handelingen: () => [{ id: 'zitten', naam: 'Ga zitten', doe }],
    }];
  }

  function dingen(): Bedienbaar[] {
    const stoel = speler.stoel();
    const opstaan = { id: OPSTAAN, naam: 'Sta op', doe: staOp };
    if (stoel) return [{ id: OPSTAAN, naam: 'Je zit', plek: () => stoel, bereik: 1, handelingen: () => [opstaan] }];
    const ik = speler.stand();
    return stoelen().filter((een) => plat(een, ik) < DICHTBIJ_M && Math.abs(een.y - ik.y) < 1).flatMap(stoelding);
  }

  return {
    staOp,
    dingen,
    /** Gaat zitten op de dichtstbijzijnde vrije stoel, als die er is. */
    zitHier() {
      const ik = speler.stand();
      const [ding] = speler.stoel() ? [] : dingen().sort((a, b) => plat(a.plek(), ik) - plat(b.plek(), ik));
      ding?.handelingen()[0]?.doe();
    },
  };
}
