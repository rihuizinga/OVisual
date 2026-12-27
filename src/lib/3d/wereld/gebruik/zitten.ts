import type { Speler } from '../speler';
import type { Bedienbaar, Handeling, Navigatie, Plaats, Zitplek } from '../typen';
import { plekOmOpTeStaan } from '../bouw/raamblik';
import { plat } from './kiesDing';

/** Zo dichtbij moet een stoel zijn, en zo ver ervoor ga je staan. */
const [DICHTBIJ_M, ERVOOR_M] = [2.5, 0.6];
/** Zit er iemand zo dichtbij, dan is de stoel bezet. */
const BEZET_M = 0.45;
/** Wie een dek hoger of lager zit, telt niet. */
const ZELFDE_DEK_M = 1;
export const OPSTAAN = 'opstaan';

/** `bijStoel`: wat je kunt doen zolang je hier zit, zoals het tafeltje uitklappen. */
export type Stoel = Zitplek & { gang?: Plaats; raam?: Plaats; bijStoel?: () => Handeling[] };

interface Opzet {
  stoelen: () => readonly Stoel[];
  mensen: () => readonly { houding: Plaats }[];
  speler: Pick<Speler, 'stand' | 'bezig' | 'stoel' | 'gaZitten' | 'staOp'> & Partial<Pick<Speler, 'rijdt'>>;
  navigatie: Navigatie;
  /** Waar je nu heen kijkt. */
  kijkhoek?: () => number;
  /** Staat je trein stil met open deuren? Dan loop je hiermee in één keer van je stoel naar het perron; anders null. */
  uitstappen?: () => (() => void) | null;
}

/** Gaan zitten en weer opstaan, op elke stoel en bank. Je staat altijd op waar je vandaan kwam. */
export function maakZitten({ stoelen, mensen, speler, navigatie, kijkhoek, uitstappen }: Opzet) {
  function plekErvoor({ x, y, z, hoek, gang }: Stoel): Plaats | null {
    const voor = gang ?? { x: x + Math.sin(hoek) * ERVOOR_M, y, z: z - Math.cos(hoek) * ERVOOR_M };
    const vloer = navigatie.vloerBij(voor);
    return vloer && { ...voor, y: vloer.hoogte(voor.x, voor.z) };
  }

  function stoelding(stoel: Stoel): Bedienbaar[] {
    const voor = plekErvoor(stoel);
    const bezet = (plek: Plaats) => Math.abs(plek.y - stoel.y) < ZELFDE_DEK_M && plat(plek, stoel) < BEZET_M;
    if (!voor || mensen().some(({ houding }) => bezet(houding))) return [];
    const { x, y, z, hoek, gang } = stoel;
    const doe = () => speler.gaZitten(stoel);
    return [{
      id: `zit-${stoel.id}`, naam: 'Zitplaats', bereik: 0.9,
      plek: () => ({ x, y: y + 0.45, z }),
      sta: () => ({ ...voor, hoek }),
      // In de trein kwam je om te zitten, niet voor het tafeltje.
      eerst: () => gang !== undefined,
      samen: 'stoel',
      handelingen: () => [{ id: 'zitten', naam: 'Ga zitten', doe }],
    }];
  }

  function dingen(): Bedienbaar[] {
    const stoel: Stoel | null = speler.stoel();
    const opstaan = { id: OPSTAAN, naam: 'Sta op', doe: () => speler.staOp() };
    if (stoel) {
      const { gang, bijStoel } = stoel;
      // In de trein kijk je door je eigen ogen en zie je je stoel niet.
      const plek = () => (gang ? plekOmOpTeStaan(stoel, gang, kijkhoek?.() ?? stoel.hoek) : stoel);
      const handelingen = () => {
        const eruit = gang ? uitstappen?.() : null;
        return [opstaan, ...(eruit ? [{ id: 'uitstappen', naam: 'Uitstappen', doe: eruit }] : []), ...(bijStoel?.() ?? [])];
      };
      return [{ id: OPSTAAN, naam: 'Je zit', plek, bereik: 1, handelingen }];
    }
    // Wie in een rolstoel zit, zit al.
    if (speler.rijdt?.()) return [];
    const ik = speler.stand();
    return stoelen().filter((een) => plat(een, ik) < DICHTBIJ_M && Math.abs(een.y - ik.y) < 1).flatMap(stoelding);
  }

  return {
    staOp: () => speler.staOp(),
    dingen,
    /** Gaat zitten op de dichtstbijzijnde vrije stoel, als die er is. */
    zitHier() {
      const ik = speler.stand();
      const [ding] = speler.stoel() ? [] : dingen().sort((a, b) => plat(a.plek(), ik) - plat(b.plek(), ik));
      ding?.handelingen()[0]?.doe();
    },
  };
}
