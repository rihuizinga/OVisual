import type { Punt } from '../../spoor/spoorpad';
import { klem, meng } from '@/lib/rekenen/getal';
import type { Hindernis, Plaats, Stand, Vloer, Zitplek } from '../../wereld/typen';
import { CHAUFFEURSVAK } from '../model/cabine';
import { LEZERS, STAANDERS, WIELKASTEN } from '../model/interieur';
import { naarBus, naarWereld, puntNaarWereld, type Busplek } from './ligging';
import { ACHTERVLOER, BINNEN, DEUREN, HALF, KNIEL_M, LANG, TREDEN, VLOER } from '../model/maten';
import { STOELEN } from '../model/stoelen';

/** Zo ver loopt de deurvloer over de stoep door. */
const OVER_STOEP_M = 0.55;
const GANG_M = 0.42;
/** Een staander is dun; je schouder gaat er een beetje langs. */
const PAAL_M = 0.03;

export interface Buszitplek extends Zitplek {
  /** Plek in het gangpad: loop hierheen en ga dan zitten. */
  gang: Plaats;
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

const vlak = (x0: number, x1: number, z0: number, z1: number): Punt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Vloerhoogte op een plek in het gangpad. */
export const vloerIn = (z: number) => meng(VLOER, ACHTERVLOER, klem((z - TREDEN.van) / (TREDEN.tot - TREDEN.van)));

/** Door de knieën zakt de kant van de deur, en de andere kant bijna niet. */
export const zakt = (x: number, kniel: number) => kniel * KNIEL_M * klem((x + BINNEN) / (2 * BINNEN));

type Hoogte = (plek: Busplek) => number;

function busvloeren(bus: Stand, { naam, open, kniel, stoep }: Deelstand): Vloer[] {
  const vloer = (id: string, soort: Vloer['soort'], omtrek: Punt[], hoogte: Hoogte): Vloer => ({
    id: `${naam}-${id}`, soort, laag: 'tapijt', vlak: omtrek.map((punt) => puntNaarWereld(bus, punt)),
    hoogte(x, z) {
      const plek = naarBus(bus, { x, y: 0, z });
      return bus.y + hoogte(plek) - zakt(plek.x, kniel());
    },
  });
  const deuren = stoep === null ? [] : DEUREN.map(({ van, tot }, i): Vloer => {
    const over = ({ x }: Busplek) => klem((x - BINNEN + 0.1) / 0.3);
    return {
      ...vloer(`deur-${i}`, 'deur', vlak(BINNEN - 0.3, HALF + OVER_STOEP_M, van + 0.08, tot - 0.08),
        (plek) => meng(VLOER, stoep + zakt(plek.x, kniel()), over(plek))),
      open: () => open(i),
    };
  });
  return [
    vloer('voor', 'trein', vlak(-BINNEN, BINNEN, 0.62, TREDEN.van), () => VLOER),
    vloer('treden', 'trap', vlak(-GANG_M, GANG_M, TREDEN.van, TREDEN.tot), ({ z }) => vloerIn(z)),
    vloer('achter', 'trein', vlak(-BINNEN, BINNEN, TREDEN.tot, LANG - 0.2), () => ACHTERVLOER),
    ...deuren,
  ];
}

interface Blok { x0: number; x1: number; z0: number; z1: number; van: number; tot: number }

const rond = (x: number, z: number, half: number, van: number, hoog: number): Blok =>
  ({ x0: x - half, x1: x + half, z0: z - half, z1: z + half, van, tot: van + hoog });

/** Alles in de bus waar je niet doorheen loopt. */
const BLOKKEN: readonly Blok[] = [
  { x0: CHAUFFEURSVAK.links, x1: CHAUFFEURSVAK.rechts, z0: CHAUFFEURSVAK.van, z1: CHAUFFEURSVAK.tot + 0.03, van: VLOER, tot: VLOER + 2 },
  ...WIELKASTEN.map(({ x, z, breed, lang, hoog }) =>
    ({ x0: x - breed / 2, x1: x + breed / 2, z0: z - lang / 2, z1: z + lang / 2, van: VLOER, tot: hoog })),
  ...STOELEN.map(({ x, z, vloer }) => ({ x0: x - 0.215, x1: x + 0.215, z0: z - 0.22, z1: z + 0.36, van: vloer, tot: vloer + 1.2 })),
  ...STAANDERS.map(([x, z, vloer]) => rond(x, z, PAAL_M, vloer, 2)),
  ...LEZERS.map(({ x, z }) => rond(x, z, 0.06, VLOER, 1.2)),
];

/** Vloeren, wanden en stoelen van een bus die op deze plek staat, voor `Navigatie`. */
export function maakBusdeel(bus: Stand, stand: Deelstand): Busdeel {
  return {
    vloeren: busvloeren(bus, stand),
    hindernissen: BLOKKEN.map(({ x0, x1, z0, z1, van, tot }) => ({
      vlak: vlak(x0, x1, z0, z1).map((punt) => puntNaarWereld(bus, punt)), van: bus.y + van - KNIEL_M, tot: bus.y + tot,
    })),
    zitplekken: STOELEN.map(({ x, z, vloer }, i) => ({
      id: `${stand.naam}-stoel-${i}`, ...naarWereld(bus, { x, y: vloer, z }), hoek: bus.hoek,
      gang: naarWereld(bus, { x: 0, y: vloerIn(z), z: Math.min(z, LANG - 0.95) }),
    })).filter((_, i) => !stand.bezet.has(i)),
  };
}

/** Is deze plek in de bus? */
export const isInBus = ({ x, y, z }: Busplek): boolean => Math.abs(x) < BINNEN + 0.06 && z > 0.1 && z < LANG - 0.1 && y > 0.1 && y < 2.6;
