import { klem, meng } from '@/lib/rekenen/getal';
import type { Punt } from '../../spoor/spoorpad';
import { CHAUFFEUR, CHAUFFEURSVAK } from '../model/cabine';
import { LEZERS, LEZER_Y, STAANDERS, STOPKNOPPEN, WIELKASTEN } from '../model/interieur';
import { ACHTERVLOER, ASSEN, BINNEN, DEUREN, HALF, HOOG, KNIEL_M, LANG, TREDEN, VLOER } from '../model/maten';
import { STOELEN } from '../model/stoelen';
import { opAssen } from '../weg/busweg';
import type { Blok, Voertuigsoort, Voertuigstoel } from './typen';

const GANG_M = 0.42;
/** Een staander is dun; je schouder gaat er een beetje langs. */
const PAAL_M = 0.03;

export const vlak = (x0: number, x1: number, z0: number, z1: number): Punt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export const rond = (x: number, z: number, half: number, van: number, hoog: number): Blok =>
  ({ x0: x - half, x1: x + half, z0: z - half, z1: z + half, van, tot: van + hoog });

/** De rug van een stoel zit aan de kant waar je niet heen kijkt. */
export const stoelblok = ({ x, z, vloer, terug }: Voertuigstoel): Blok =>
  ({ x0: x - 0.215, x1: x + 0.215, z0: z - (terug ? 0.36 : 0.22), z1: z + (terug ? 0.22 : 0.36), van: vloer, tot: vloer + 1.2 });

const vloerIn = (z: number) => meng(VLOER, ACHTERVLOER, klem((z - TREDEN.van) / (TREDEN.tot - TREDEN.van)));

/** De lage stadsbus van EBS. */
export const STADSBUS: Voertuigsoort = {
  naam: 'bus', lang: LANG, half: HALF, binnen: BINNEN, dak: HOOG.dak, plafond: HOOG.plafond, vloer: VLOER,
  deuren: DEUREN, deurnamen: ['De voordeur', 'De middelste deur'],
  kniel: KNIEL_M, neus: ASSEN.voor, begin: 9,
  standOp: opAssen(ASSEN),
  vloeren: [
    { id: 'voor', soort: 'trein', vlak: vlak(-BINNEN, BINNEN, 0.62, TREDEN.van), hoogte: () => VLOER },
    { id: 'treden', soort: 'trap', vlak: vlak(-GANG_M, GANG_M, TREDEN.van, TREDEN.tot), hoogte: vloerIn },
    { id: 'achter', soort: 'trein', vlak: vlak(-BINNEN, BINNEN, TREDEN.tot, LANG - 0.2), hoogte: () => ACHTERVLOER },
  ],
  vloerIn,
  blokken: [
    { x0: CHAUFFEURSVAK.links, x1: CHAUFFEURSVAK.rechts, z0: CHAUFFEURSVAK.van, z1: CHAUFFEURSVAK.tot + 0.03, van: VLOER, tot: VLOER + 2 },
    ...WIELKASTEN.map(({ x, z, breed, lang, hoog }) =>
      ({ x0: x - breed / 2, x1: x + breed / 2, z0: z - lang / 2, z1: z + lang / 2, van: VLOER, tot: hoog })),
    ...STOELEN.map(stoelblok),
    ...STAANDERS.map(([x, z, vloer]) => rond(x, z, PAAL_M, vloer, 2)),
    ...LEZERS.map(({ x, z }) => rond(x, z, 0.06, VLOER, 1.2)),
  ],
  stoelen: STOELEN, lezers: LEZERS, lezerY: LEZER_Y, stopknoppen: STOPKNOPPEN,
  bestuurder: CHAUFFEUR, cabines: [CHAUFFEURSVAK], achterWand: 3.4,
};
