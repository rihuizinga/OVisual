import type { Plattegrond } from '@/services/ov/types';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie, PERRON_Y } from '../../spoor/wereld';
import { doorsnede, dwarsBij, maakStelsel, rechthoek, reeks } from '../basis/stelsel';
import type { Roltrap } from '../verticaal/roltrap';
import type { Liftplan } from '../verticaal/lift';
import type { Trap, Trapstijl } from '../verticaal/trap';
import { STAAL } from '../onderdelen/verven';

/**
 * Maatvoering van station Delft. Bronnen en schattingen staan in `docs/stations/delft.md`.
 * Dwars (v) loopt van de stadskant af naar het oosten, langs (u) met het spoor mee naar het zuiden. Meters, straat is 0.
 */
export const HAL_Y = 0;
export const TUSSEN_Y = -4.2;
export const PERRONVLOER_Y = -9;
export const SPOORVLOER_Y = PERRONVLOER_Y - PERRON_Y;
export const PLAFOND_Y = -4.9;
export const TUNNELDAK_Y = -4.3;
/** Onderkant van de halvloer. */
export const VLOERDIK_Y = -0.7;
/**
 * Onderkant van de overstek, en bovenkant van het glas van de hal. Gemeten op foto's aan mensen vlak voor de gevel; reken op een halve
 * meter speling.
 */
export const GEVEL_Y = 4.7;
/** Het dak van de hal zelf, dat als een bol tussen de verdiepingen van het kantoor zit. De hoogte is een schatting. */
export const HALDAK_Y = 8.9;

/** Kruispunt van de tussenverdieping, ten opzichte van het kaartpunt van het station, en de richting van het spoor daar. */
export const KAARTPUNT = { lat: 52.0066680908203, lng: 4.35638904571533 };
const KRUISPUNT: Punt = [22.1, -64.9];
const SPOORRICHTING: Punt = [0.2526, 0.9676];

/** Halve breedte van de ruimte boven de tussenverdieping, en waar die begint en eindigt. */
export const SCHACHT_V = 13.4;
export const [NOORD_U, ZUID_U] = [-15.1, 23.4];
const TUSSEN_NOORD_U = -2.7;
const TUSSEN_ZUID_U = 10.8;

/** Omtrek van de hal, langs de gevels van het gebouw; de winkels liggen erin. */
export const HAL: Punt[] = [
  [-27, 18],
  [-16.6, 13.7],
  [23.1, 13.6],
  [23.2, -13.4],
  [15.6, -46],
  [-27, -46],
];
/** Hoofdgebouw volgens de BGT. */
export const GEBOUW: Punt[] = [
  [12.3, -60.4],
  [-0.3, -91.2],
  [-19.7, -91.2],
  [-35.6, -84.7],
  [-53.2, -9.9],
  [-49.4, 6.7],
  [-45, 25.5],
  [-16.7, 13.8],
  [-16.4, 13.7],
  [23.1, 13.6],
  [23.2, -13.4],
];

/** De brede trap ligt aan weerszijden van de roltrappen: van en tot, gemeten vanaf het midden. */
export const HALTRAP = [2.82, 7.6] as const;

/** Opening in de halvloer waar roltrappen en trappen naar beneden gaan. */
export const VIDE: Punt[] = [
  [-12.2, NOORD_U],
  [-HALTRAP[1], NOORD_U],
  [-HALTRAP[1], -12.1],
  [-HALTRAP[0], -12.1],
  [-HALTRAP[0], NOORD_U],
  [HALTRAP[0], NOORD_U],
  [HALTRAP[0], -12.1],
  [HALTRAP[1], -12.1],
  [HALTRAP[1], NOORD_U],
  [12.2, NOORD_U],
  [12.2, 3],
  [11.92, 3],
  [11.92, 5.4],
  [12.2, 5.4],
  [12.2, 11],
  [-12.2, 11],
  [-12.2, 5.4],
  [-11.92, 5.4],
  [-11.92, 3],
  [-12.2, 3],
];

/** Tussenverdieping, met tongen waar trappen beginnen en eindigen. */
export const TUSSENVLOER: Punt[] = [
  [-13.2, TUSSEN_NOORD_U],
  [-10.5, TUSSEN_NOORD_U],
  [-10.5, -4.6],
  [-HALTRAP[1], -4.6],
  [-HALTRAP[1], -6],
  [-HALTRAP[0], -6],
  [-HALTRAP[0], TUSSEN_NOORD_U],
  [HALTRAP[0], TUSSEN_NOORD_U],
  [HALTRAP[0], -6],
  [HALTRAP[1], -6],
  [HALTRAP[1], -4.6],
  [10.5, -4.6],
  [10.5, TUSSEN_NOORD_U],
  [13.2, TUSSEN_NOORD_U],
  [13.2, TUSSEN_ZUID_U],
  [10.5, TUSSEN_ZUID_U],
  [10.5, 12.7],
  [7.4, 12.7],
  [7.4, 15],
  [-7.4, 15],
  [-7.4, 12.7],
  [-10.5, 12.7],
  [-10.5, TUSSEN_ZUID_U],
  [-13.2, TUSSEN_ZUID_U],
];

/** Van beneden gezien van links naar rechts; de linker gaat omlaag, zoals op een foto van de eigenaar. */
const HALROLTRAPPEN = [
  { v: -1.55, richting: 'omlaag' },
  { v: 0, richting: 'omhoog' },
  { v: 1.55, richting: 'omhoog' },
] as const;

export function maakRoltrappen(): { boven: Roltrap[]; onder: Roltrap[] } {
  return {
    boven: HALROLTRAPPEN.map(({ v, richting }, i) => ({
      id: `roltrap-hal-${i + 1}`,
      boven: [v, NOORD_U],
      onder: [v, TUSSEN_NOORD_U],
      yBoven: HAL_Y,
      yOnder: TUSSEN_Y,
      breed: 1.5,
      richting,
      palen: true,
      vloerBoven: 'hal',
      vloerOnder: 'tussen',
    })),
    onder: PERRONKANTEN.flatMap(
      ({ kant, id, sporen }) =>
        [
          {
            id: `roltrap-${id}-noord`,
            boven: [kant * 11.3, TUSSEN_NOORD_U],
            onder: [kant * 11.3, -14.7],
            yBoven: TUSSEN_Y,
            yOnder: PERRONVLOER_Y,
            breed: 1.5,
            richting: 'omhoog',
            sporen,
            vloerBoven: 'tussen',
            vloerOnder: id,
          },
          {
            id: `roltrap-${id}-zuid`,
            boven: [kant * 11.3, TUSSEN_ZUID_U],
            onder: [kant * 11.3, 22.8],
            yBoven: TUSSEN_Y,
            yOnder: PERRONVLOER_Y,
            breed: 1.5,
            richting: 'omlaag',
            sporen,
            vloerBoven: 'tussen',
            vloerOnder: id,
          },
        ] satisfies Roltrap[],
    ),
  };
}

/** Het westelijke eilandperron heeft spoor 3 en 4, het oostelijke 1 en 2. */
export const PERRONKANTEN = [
  { kant: -1, id: 'perron-3-4', sporen: ['3', '4'] },
  { kant: 1, id: 'perron-1-2', sporen: ['1', '2'] },
] as const;

/** Grijs met lichte strepen en een metalen leuning, zoals op foto's van de eigenaar. */
const GRIJZE_TRAP: Trapstijl = { trede: { kleur: '#8b8f92', ruw: 0.55 }, streep: { kleur: '#eceeee', ruw: 0.6 }, leuning: STAAL };

export function maakTrappen(): Trap[] {
  return [
    ...[-1, 1].map((kant): Trap => ({
      id: `trap-hal-${kant < 0 ? 'west' : 'oost'}`,
      boven: [(kant * (HALTRAP[0] + HALTRAP[1])) / 2, -12.1],
      onder: [(kant * (HALTRAP[0] + HALTRAP[1])) / 2, -6],
      yBoven: HAL_Y,
      yOnder: TUSSEN_Y,
      breed: HALTRAP[1] - HALTRAP[0] - 0.1,
      vloerBoven: 'hal',
      vloerOnder: 'tussen',
      ...GRIJZE_TRAP,
    })),
    ...PERRONKANTEN.flatMap(
      ({ kant, id, sporen }) =>
        [
          {
            id: `trap-${id}-noord`,
            boven: [kant * 9.1, -4.6],
            onder: [kant * 9.1, -14.5],
            yBoven: TUSSEN_Y,
            yOnder: PERRONVLOER_Y,
            breed: 2.7,
            bordes: [5.9, 7.4],
            sporen,
            vloerBoven: 'tussen',
            vloerOnder: id,
          },
          {
            id: `trap-${id}-zuid`,
            boven: [kant * 9.1, 12.7],
            onder: [kant * 9.1, 22.6],
            yBoven: TUSSEN_Y,
            yOnder: PERRONVLOER_Y,
            breed: 2.7,
            bordes: [5.9, 7.4],
            sporen,
            vloerBoven: 'tussen',
            vloerOnder: id,
          },
        ] satisfies Trap[],
    ),
  ];
}

export function maakLiften(): Liftplan[] {
  return PERRONKANTEN.map(({ kant, id, sporen }) => {
    const binnen = kant < 0 ? 1 : -1;
    return {
      id,
      v: kant * 10.9,
      u: 4.2,
      sporen,
      top: 3.2,
      staaldeur: true,
      stops: [
        { y: HAL_Y, kant, vloer: 'hal' },
        { y: TUSSEN_Y, kant: binnen, vloer: 'tussen' },
        { y: PERRONVLOER_Y, kant: binnen, vloer: id },
      ],
    };
  });
}

/** Rekent de sporen en perrons van de kaart om naar het stelsel van Delft. */
export function meetSporen(plattegrond: Plattegrond) {
  const naar = maakProjectie(plattegrond.station);
  const [dx, dz] = naar([KAARTPUNT.lat, KAARTPUNT.lng]);
  const stelsel = maakStelsel([KRUISPUNT[0] + dx, KRUISPUNT[1] + dz], SPOORRICHTING);
  const lokaal = (lijn: readonly [number, number][]) => lijn.map((punt) => stelsel.naarLokaal(naar(punt)));
  const vlakken = plattegrond.perrons.filter(({ soort, hoogte }) => soort === 'trein' && hoogte < 0).map(({ vlak }) => lokaal(vlak));
  const lijnen = plattegrond.sporen.filter(({ soort, hoogte }) => soort === 'trein' && hoogte < 0).map(({ lijn }) => lokaal(lijn));
  lijnen.sort((a, b) => dwarsBij(a, 0) - dwarsBij(b, 0));
  if (vlakken.length !== 2 || lijnen.length !== 4) return null;
  vlakken.sort((a, b) => a[0]![0] - b[0]![0]);

  const perrons = PERRONKANTEN.map(({ kant, id, sporen }, i) => {
    const vlak = vlakken[i]!;
    const langs = vlak.map(([, u]) => u);
    const [van, tot] = [Math.min(...langs) + 9, Math.max(...langs) - 5];
    const bij = new Map<number, [number, number]>();
    const rand = (u: number): [number, number] => {
      const plek = Math.max(van, Math.min(tot, u));
      let randen = bij.get(plek);
      if (!randen) bij.set(plek, (randen = doorsnede(vlak, plek)!));
      return randen;
    };
    const midden = (u: number) => (rand(u)[0] + rand(u)[1]) / 2;
    const us = reeks(van, tot, 5);
    const omtrek: Punt[] = [...us.map((u): Punt => [rand(u)[0], u]), ...us.toReversed().map((u): Punt => [rand(u)[1], u])];
    return { kant, id, sporen, van, tot, rand, midden, us, omtrek };
  });
  const spoor = (i: number) => (u: number) => dwarsBij(lijnen[i]!, u);
  return {
    stelsel,
    perrons,
    lijnen,
    wanden: [(u: number) => spoor(0)(u) - 2.7, (u: number) => spoor(3)(u) + 2.7] as const,
    /** Midden tussen de twee binnenste sporen. */
    tussenwand: (u: number) => (spoor(1)(u) + spoor(2)(u)) / 2,
    spoor,
    bereik: [-190, 330] as const,
  };
}

export type Sporenplan = NonNullable<ReturnType<typeof meetSporen>>;
export type Perronplan = Sporenplan['perrons'][number];

/** Vloer in de vide die niet onder de hal door loopt: het gat rond trappen en liften op een perron. */
export const liftgat = (kant: number): Punt[] => rechthoek(kant * 10.9 - 1.02, 3.08, kant * 10.9 + 1.02, 5.32);
