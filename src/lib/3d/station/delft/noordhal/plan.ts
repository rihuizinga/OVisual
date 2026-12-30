import type { Punt } from '../../../spoor/spoorpad';
import { HAL } from '../plan';
import { GANG_NOORD, SCHUIN } from '../ingang/deuren';
import { boog, hoek } from './bocht';

/**
 * De lage hal achter de noordingang, aan de kant van het Huis van Delft. Het is één open ruimte: links de winkels, rechts het glas dat van
 * de grote hal tot aan de noordingang doorloopt, en daartussen een rond blok met The Döner Company en de Kiosk. Zo staat het op foto's van
 * de eigenaar. De loop komt van de voetpaden op de kaart; de maten zijn geschat.
 */
export const NOORDHAL = { west: -12.8, oost: -1.4, engte: -10.2, noord: GANG_NOORD, zuid: -39.8 } as const;
/** Hier sluit de vloer aan op die van de grote hal. */
export const VLOER_ZUID = -46;
/** Onderkant van de latten, en tot hoever de wand boven een winkel recht is voor hij naar het plafond buigt. */
export const [NOORDHAL_Y, BOCHT_Y] = [4.5, 3.5];
/** Zo hoog is de doorgang aan de kant van de grote hal. */
export const DOORGANG_Y = 3.7;
/** Bovenkant van het glas. */
export const GLAS_Y = 4.6;
/** Eén zuil voor The Döner Company, en een rij langs het glas. */
export const NOORDZUILEN: readonly Punt[] = [[-4.4, -52], [3.8, -64.8], [0.5, -73], [-2.7, -81]];
/**
 * Winkels langs de noordhal: van en tot, en hoe diep. De AH zit het dichtst bij de grote hal, met Starbucks er direct naast. The Döner
 * Company zit in de kop van het eiland, met aan beide kanten mozaïek: dat wees de eigenaar aan op een foto.
 */
export const NOORDPANDEN = { starbucks: [-73.8, -61.8, 6], ah: [-61.5, -51.5, 6], doner: [-58.2, -52.2, 10] } as const;

const { west, oost, engte, noord, zuid } = NOORDHAL;
const { ah, starbucks, doner } = NOORDPANDEN;

/**
 * Het blok met The Döner Company en de Kiosk is een eiland waar je aan alle kanten omheen loopt. Dat zegt de eigenaar; hoe breed het is en
 * hoe ver het van het glas staat is geschat.
 */
export const EILAND = { oost: 14 } as const;
/** De gevel van de grote hal loopt hier door tot aan de schuine gevel. */
export const GLASGANG: readonly [Punt, Punt] = [HAL[4]!, SCHUIN[0]];
/** Hier komt de noordwand bij het glas van de grote hal. */
export const GLAS_V = HAL[4]![0] + ((HAL[3]![0] - HAL[4]![0]) * (zuid - HAL[4]![1])) / (HAL[3]![1] - HAL[4]![1]);
/** De gang van de tweede deur van The Döner Company naar de grote hal, van west naar oost. */
export const DONERGANG = { van: 6.35, tot: 8.6 } as const;
/** Zo rond is de hoek van het eiland naast de Kiosk. */
export const HOEK_M = 0.5;

/** Voetlijn van alle wanden, met de noordhal aan de linkerhand: het eiland van de Kiosk linksom, en de westkant van noord naar zuid. */
export const WANDEN = {
  eilandVoor: [
    ...hoek([oost + HOEK_M, zuid], [oost, zuid], [oost, zuid - HOEK_M]),
    ...boog([oost, zuid - HOEK_M], [oost, doner[1]]).slice(1),
  ],
  eiland: [
    // Eerst een klein stuk recht: anders sluit het wit boven de winkel er niet op aan.
    [oost, doner[0]], ...boog([oost, doner[0] - 0.4], [oost, -61.2], [0.4, -63], [3.8, -63]),
    ...boog([3.8, -63], [6.4, -63], [8.4, -61.2], [9.1, -57.5]).slice(1),
    ...boog([9.1, -57.5], [10.6, -49], [13.6, -44], [EILAND.oost, zuid]).slice(1),
  ],
  westNoord: boog([west, noord], [west, starbucks[0]]),
  westMidden: boog([west, starbucks[1]], [west, ah[0]]),
  westZuid: [
    ...boog([west, ah[1]], [west + 0.1, -49.4], [engte - 0.1, -48.6], [engte, -45.4]),
    ...boog([engte, -45.4], [engte, zuid - 2]).slice(1),
    ...hoek([engte, zuid - 2], [engte, zuid], [engte - 2, zuid]).slice(1),
    [-20.2, zuid],
  ],
} satisfies Record<string, Punt[]>;

/** Zoveel ruimte houd je om de ronde kop van het eiland: sneed je hem krap af, dan zat de camera ineens in de muur. */
const KOP_RUIM_M = 0.45;

/** De wandlijn een stukje naar buiten, met de vloer aan de linkerhand. Voor de winkel en in de smalle gang langs het glas niet. */
const ruimer = (lijn: readonly Punt[], meest: number): Punt[] => lijn.map(([v, u], i) => {
  const [[av, au], [bv, bu]] = [lijn[Math.max(0, i - 1)]!, lijn[Math.min(lijn.length - 1, i + 1)]!];
  const lang = Math.hypot(bv - av, bu - au) || 1;
  const ver = meest * Math.min(1, Math.max(0, (v - oost) / 3), Math.max(0, (-47 - u) / 6));
  return [v + ((bu - au) / lang) * ver, u - ((bv - av) / lang) * ver];
});

/** Omtrek van de vloer; het eiland is er een hap uit. */
export const noordvloer = (): Punt[] => {
  const binnen = (lijn: readonly Punt[]) => lijn.filter(([, u]) => u <= VLOER_ZUID);
  const [eiland, zijkant] = [ruimer(binnen(WANDEN.eiland), KOP_RUIM_M), binnen(WANDEN.westZuid)];
  return [
    [oost, VLOER_ZUID], ...eiland, [eiland.at(-1)![0] + 0.3, VLOER_ZUID], ...GLASGANG, SCHUIN[1],
    [west, noord], [west, ah[1]], ...zijkant, [engte, VLOER_ZUID],
  ];
};

const diep = ([van, tot, d]: readonly [number, number, number]): Punt[] => [[west - d - 0.2, van], [west - d - 0.2, tot]];
/** Achterkant van The Döner Company. */
const DONER_ACHTER = oost + doner[2] + 0.2;

/** De delen van het gebouw waar je niet in kunt: alles behalve de hal, de noordhal en de winkels. */
export const KANTOORDELEN: readonly Punt[][] = [
  [
    [-27.2, 18], [-45, 25.5], [-49.4, 6.7], [-53.2, -9.9], [-35.6, -84.7], [-19.7, noord],
    ...WANDEN.westNoord, ...diep(starbucks), ...WANDEN.westMidden, ...diep(ah), ...WANDEN.westZuid, [-27.2, zuid],
  ],
  // Het eiland achter en naast de winkels; de Kiosk en de gang naar de tweede deur blijven vrij.
  [
    ...WANDEN.eiland, [DONERGANG.tot + 0.05, zuid], [DONERGANG.tot + 0.05, doner[1] + 0.1], [DONER_ACHTER, doner[1] + 0.1],
    [DONER_ACHTER, doner[0] - 0.2], [oost, doner[0] - 0.2],
  ],
];

/** Aan de westkant, bij het water, staat er kantoor voor de hal: daar kijk je nergens naar binnen. */
export const achterKantoor = (v: number, u: number): boolean => v < -50 && u < 8;
