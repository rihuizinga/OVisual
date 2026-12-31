import type { Speler } from '../speler';
import type { Bedienbaar, Handeling, Navigatie, Plaats, Stand, Zitplek } from '../typen';
import { OOGHOOGTE_ZITTEND_M, plekOmOpTeStaan, type Raamplek } from '../bouw/raamblik';
import { plat } from './kiesDing';

/** Zo dichtbij moet een stoel zijn, en zo ver ervoor ga je staan. */
const [DICHTBIJ_M, ERVOOR_M] = [2.5, 0.6];
/** Zit er iemand zo dichtbij, dan is de stoel bezet. */
const BEZET_M = 0.45;
/** Wie een dek hoger of lager zit, telt niet. */
const ZELFDE_DEK_M = 1;
export const OPSTAAN = 'opstaan';

/** Een fijne stoel mag zoveel verder weg zijn: aan het raam in plaats van aan het gangpad. */
const VOORRANG_M = 0.7;

/** `fijn`: hier heb je vrij zicht. `bijStoel`: wat je kunt doen zolang je hier zit, zoals het tafeltje uitklappen. */
export type Stoel = Zitplek & { eigenOgen?: boolean; gang?: Plaats; raam?: Raamplek; fijn?: boolean; bijStoel?: () => Handeling[] };

interface Opzet {
  stoelen: () => readonly Stoel[];
  mensen: () => readonly { houding: Plaats }[];
  speler: Pick<Speler, 'stand' | 'bezig' | 'stoel' | 'gaZitten' | 'staOp'> & Partial<Pick<Speler, 'rijdt'>>;
  navigatie: Navigatie;
  /** Vraagt iemand je iets? Dan blijft de rest even weg. */
  gevraagd?: () => boolean;
  /** Waar je nu heen kijkt. */
  kijkhoek?: () => number;
  /** Staat je trein stil met open deuren? Dan loop je hiermee in één keer van je stoel naar het perron; anders null. */
  uitstappen?: () => (() => void) | null;
  /** Is er vlak bij deze stoel een fijnere vrij? Dan waar je daarvoor heen loopt; anders null. */
  beter?: (stoel: Stoel, ik: Plaats) => Stand | null;
}

type Loper = (plek: Stand, naam: string, na: () => void) => void;

/** Gaan zitten en weer opstaan, op elke stoel en bank. Je staat altijd op waar je vandaan kwam. */
export function maakZitten({ stoelen, mensen, speler, navigatie, kijkhoek, uitstappen, beter, gevraagd = () => false }: Opzet) {
  let loper: Loper | null = null;

  function plekErvoor({ x, y, z, hoek, gang, uit }: Stoel): Plaats | null {
    const voor = gang ?? uit ?? { x: x + Math.sin(hoek) * ERVOOR_M, y, z: z - Math.cos(hoek) * ERVOOR_M };
    const vloer = navigatie.vloerBij(voor);
    return vloer && { ...voor, y: vloer.hoogte(voor.x, voor.z) };
  }

  function stoelding(stoel: Stoel): Bedienbaar[] {
    const voor = plekErvoor(stoel);
    const bezet = (plek: Plaats) => Math.abs(plek.y - stoel.y) < ZELFDE_DEK_M && plat(plek, stoel) < BEZET_M;
    if (!voor || mensen().some(({ houding }) => bezet(houding))) return [];
    const { x, y, z, hoek, gang } = stoel;
    const doe = () => {
      const plek = loper && beter?.(stoel, speler.stand());
      if (plek) loper!(plek, 'een stoel aan het raam', zitHier);
      else speler.gaZitten(stoel);
    };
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

  /** Wie in een rolstoel zit, zit al. */
  const inBuurt = (ik: Plaats) =>
    (speler.rijdt?.() ? [] : stoelen().filter((een) => plat(een, ik) < DICHTBIJ_M && Math.abs(een.y - ik.y) < 1));

  function dingen(): Bedienbaar[] {
    const stoel: Stoel | null = speler.stoel();
    const opstaan = { id: OPSTAAN, naam: 'Sta op', doe: () => speler.staOp() };
    if (stoel) {
      // Loop je weg, dan sta je vanzelf op.
      if (gevraagd()) return [];
      const { gang, bijStoel } = stoel;
      // In de trein kijk je door je eigen ogen en zie je je stoel niet.
      // In een rijdende bus schuift je stoel mee: vraag elk beeld waar hij nu is, anders springt de knop.
      const plek = () => {
        const nu: Stoel = speler.stoel() ?? stoel;
        if (nu.eigenOgen) {
          const blik = kijkhoek?.() ?? nu.hoek;
          return { x: nu.x + Math.sin(blik) * 0.55, y: nu.y + OOGHOOGTE_ZITTEND_M - 0.28, z: nu.z - Math.cos(blik) * 0.55 };
        }
        return nu.gang ? plekOmOpTeStaan(nu, nu.gang, kijkhoek?.() ?? nu.hoek) : nu;
      };
      const eruit = gang ? uitstappen?.() : null;
      const uit = eruit ? [{ id: 'uitstappen', naam: 'Uitstappen', doe: eruit }] : [];
      const handelingen = () => [opstaan, ...uit, ...(bijStoel?.() ?? [])];
      return [{ id: OPSTAAN, naam: 'Je zit', altijd: true, plek, bereik: 1, handelingen }];
    }
    return inBuurt(speler.stand()).flatMap(stoelding);
  }

  /** Gaat zitten op de dichtstbijzijnde vrije stoel, als die er is; het liefst op een fijne. */
  function zitHier() {
    const ik = speler.stand();
    if (speler.stoel()) return;
    const ver = (stoel: Stoel) => plat(stoel, ik) - (stoel.fijn ? VOORRANG_M : 0);
    const [ding] = inBuurt(ik).sort((a, b) => ver(a) - ver(b)).flatMap(stoelding);
    ding?.handelingen()[0]?.doe();
  }

  return {
    zitHier,
    /** Hoe je personage ergens heen loopt; zonder ga je zitten waar je bent. */
    zetLoper: (nieuw: Loper) => void (loper = nieuw),
    staOp: () => speler.staOp(),
    dingen,
  };
}
