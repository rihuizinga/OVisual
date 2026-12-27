import type { Punt } from '../../spoor/spoorpad';
import { klem, meng } from '@/lib/rekenen/getal';
import type { Hindernis, Plaats, Vloer, Zitplek } from '../../wereld/typen';
import { STADSBUS, vlak } from '../soort/stadsbus';
import type { Voertuigsoort, Voertuigstoel } from '../soort/typen';
import { isFijn } from './stoelkeuze';
import { hoekIn, naarBus, naarWereld, puntNaarWereld, type Busplek, type Rijstand } from './ligging';

/** Zo ver loopt de deurvloer over de stoep door. */
const OVER_STOEP_M = 0.55;

export interface Buszitplek extends Zitplek {
  /** Plek in het gangpad: loop hierheen en ga dan zitten. */
  gang: Plaats;
  /** Aan het raam, vooruit en met vrij zicht. Een `raam` geven we niet: er staat een stijl naast je, dus schuin vooruit zie je meer. */
  fijn: boolean;
}

export interface Busdeel {
  vloeren: Vloer[];
  hindernissen: Hindernis[];
  zitplekken: Buszitplek[];
}

export interface Deelstand {
  naam: string;
  /** Staat een deur zo ver open dat je erdoor kunt? */
  open: (deur: number) => boolean;
  /** Hoe ver hij door de knieën is, van 0 tot 1. */
  kniel: () => number;
  /** Hoogte van de stoep boven de weg; null als er geen stoep is, zoals onderweg. */
  stoep: number | null;
  /** Nummers van stoelen waar al iemand zit. */
  bezet: ReadonlySet<number>;
}

/** Door de knieën zakt de kant van de deur, en de andere kant bijna niet. */
export const zakt = (x: number, kniel: number, { kniel: diep, binnen }: Voertuigsoort = STADSBUS) =>
  kniel * diep * klem((x + binnen) / (2 * binnen));

type Hoogte = (plek: Busplek) => number;

function busvloeren(bus: Rijstand, { naam, open, kniel, stoep }: Deelstand, soort: Voertuigsoort): Vloer[] {
  const { binnen, half, vloer: basis } = soort;
  const vloer = (id: string, wat: Vloer['soort'], omtrek: Punt[], hoogte: Hoogte): Vloer => ({
    id: `${naam}-${id}`, soort: wat, laag: 'tapijt', vlak: omtrek.map((punt) => puntNaarWereld(bus, punt)),
    hoogte(x, z) {
      const plek = naarBus(bus, { x, y: 0, z });
      return bus.y + hoogte(plek) - zakt(plek.x, kniel(), soort);
    },
  });
  const deuren = stoep === null ? [] : soort.deuren.map(({ van, tot, kant = 1 }, i): Vloer => {
    const over = ({ x }: Busplek) => klem((kant * x - binnen + 0.1) / 0.3);
    const [x0, x1] = [binnen - 0.3, half + OVER_STOEP_M];
    return {
      ...vloer(`deur-${i}`, 'deur', kant === 1 ? vlak(x0, x1, van + 0.08, tot - 0.08) : vlak(-x1, -x0, van + 0.08, tot - 0.08),
        (plek) => meng(basis, stoep + zakt(plek.x, kniel(), soort), over(plek))),
      open: () => open(i),
    };
  });
  return [...soort.vloeren.map(({ id, soort: wat, vlak: omtrek, hoogte }) => vloer(id, wat, omtrek, ({ z }) => hoogte(z))), ...deuren];
}

function zitplek(bus: Rijstand, naam: string, stoel: Voertuigstoel, nummer: number, soort: Voertuigsoort): Buszitplek {
  const { x, z, vloer, terug } = stoel;
  return {
    id: `${naam}-stoel-${nummer}`, ...naarWereld(bus, { x, y: vloer, z }), hoek: hoekIn(bus, z) + (terug ? Math.PI : 0),
    gang: naarWereld(bus, { x: 0, y: soort.vloerIn(z), z: Math.min(z, soort.lang - 0.95) }),
    fijn: isFijn(stoel, soort),
  };
}

/** Vloeren, wanden en stoelen van een voertuig dat op deze plek staat, voor `Navigatie`. */
export function maakBusdeel(bus: Rijstand, stand: Deelstand, soort: Voertuigsoort = STADSBUS): Busdeel {
  return {
    vloeren: busvloeren(bus, stand, soort),
    hindernissen: soort.blokken.map(({ x0, x1, z0, z1, van, tot }) => ({
      vlak: vlak(x0, x1, z0, z1).map((punt) => puntNaarWereld(bus, punt)), van: bus.y + van - soort.kniel, tot: bus.y + tot,
    })),
    zitplekken: soort.stoelen.map((stoel, i) => zitplek(bus, stand.naam, stoel, i, soort)).filter((_, i) => !stand.bezet.has(i)),
  };
}

/** Is deze plek in het voertuig? */
export const isInBus = ({ x, y, z }: Busplek, { binnen, lang }: Voertuigsoort = STADSBUS): boolean =>
  Math.abs(x) < binnen + 0.06 && z > 0.1 && z < lang - 0.1 && y > 0.1 && y < 2.6;
