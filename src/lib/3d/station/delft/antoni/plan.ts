import { HART_M, linksom, maakToeval, wandzijden, type Blok, type Kelder, type Zuil } from '../../../fiets';
import type { Punt } from '../../../spoor/spoorpad';
import { plekOp, HALF_M, ZIJDEUR } from '../zaal/baan';

/**
 * Stalling 3, "Antoni", rechts in de tunnel als je van de Coenderstraat komt. De plattegrond van het ontwerpbureau is hier overgenomen
 * in beeldpunten; de schaal en de plek volgen uit het gebouw erboven op de gemeentekaart. Zie `docs/stalling-delft.md`.
 */
const PER_M = 23.3;
const ANKER = { beeld: [1155, 255], plek: plekOp(ZIJDEUR[1], -HALF_M) } as const;
/** Vloer van de hal, en hoeveel hoger je binnenkomt. */
export const ANTONI_Y = -5.02;
export const TRAP_M = 1.07;
/** Iets hoger dan in het echt (2,6): onze bovenste fietsen steken hoger uit. */
export const HAL_HOOG = 2.72;
/** Hoogte van het plafond bij de ingang, vanaf de vloer van de hal. */
export const ENTREE_HOOG = 3.46;
export const NULPUNT = { v: -28, u: 130, graden: -90 } as const;

const naarStation = ([x, y]: Punt): Punt => [ANKER.plek[0] + (x - ANKER.beeld[0]) / PER_M, ANKER.plek[1] + (y - ANKER.beeld[1]) / PER_M];
/** Van stationsmaten naar die van de stalling: x naar het noorden, z naar het oosten. */
export const naarHal = ([v, u]: Punt): Punt => [NULPUNT.u - u, v - NULPUNT.v];
/** Van een punt op de plattegrond naar de maten van de stalling. */
export const op = (x: number, y: number): Punt => naarHal(naarStation([x, y]));

/** Voet van de trap, links en rechts voor wie naar buiten loopt. */
export const VOET = [op(1110, 476), op(1225, 476)] as const;
/** Boven de trap knikken de wanden naar de ingang toe. */
export const KNIK = [op(1160, 272), op(1278, 265)] as const;
export const DEUR = [naarHal(plekOp(ZIJDEUR[1], -HALF_M)), naarHal(plekOp(ZIJDEUR[0], -HALF_M))] as const;
/** De traptreden lopen van y 476 tot 338 op de plattegrond. */
export const TRAP_X = [op(0, 476)[0], op(0, 338)[0]] as const;
/** Het plafond loopt mee omhoog, maar begint later. */
export const PLAFOND_X = [op(0, 440)[0], op(0, 325)[0]] as const;
/** Zuil midden in de ingang. */
export const DEURZUIL: Zuil = { plek: op(1203, 240), straal: 0.17 };
/** Achter glas zit de beheerder. */
export const LOGE: Punt[] = [VOET[0], op(1015, 512), op(965, 500), op(965, 390), op(1148, 325)];

const HOEKEN: Punt[] = [
  VOET[1], op(1225, 1480), op(1090, 1480), op(1090, 1530), op(288, 1530), op(288, 1480), op(243, 1480), op(243, 1118), op(375, 1062),
  op(375, 775), LOGE[1]!, VOET[0],
];
export const HAL: Punt[] = linksom(HOEKEN);

/** Midden van elke gang op de plattegrond, van rij 1 aan de oostkant tot rij 9. */
const GANGEN = [1199, 1085, 971, 857, 744, 630, 516, 402, 268];
/** Bovenrand van de dubbele rekken tussen twee gangen; onderaan houden ze allemaal op dezelfde lijn op. */
const REKTOP = [596, 596, 642, 689, 736, 784, 830, 1152];
const REKVOET = 1438;
export const GANG_M = 1.55;

const maakBlokken = (): Blok[] => GANGEN.flatMap((x, i): Blok[] => {
  const basis = { letter: String(i + 1), z: op(x, 0)[1], van: op(0, REKVOET)[0], gang: GANG_M };
  const [oost, west] = [REKTOP[i - 1], REKTOP[i]];
  return [
    ...(oost ? [{ ...basis, tot: op(0, oost)[0], zijden: [1] } satisfies Blok] : []),
    // Rug aan rug staan de fietsen om en om, zodat de voorwielen langs elkaar passen.
    ...(west ? [{ ...basis, van: basis.van + HART_M / 2, tot: op(0, west)[0], zijden: [-1], eerste: 101 } satisfies Blok] : []),
  ];
});

/** Alle zuilen van de plattegrond: x, y, en 1 voor een dikke. */
const ZUILEN: readonly (readonly [number, number, 0 | 1])[] = [
  [1053, 632, 1], [1053, 777, 1], [1060, 1248, 1], [891, 699, 1], [891, 844, 1], [944, 972, 1], [944, 1112, 1], [904, 1248, 0],
  [901, 1392, 0], [833, 859, 1], [703, 768, 0], [703, 913, 1], [703, 1053, 0], [703, 1162, 0], [720, 1248, 0], [714, 1392, 0],
  [572, 967, 1], [549, 1248, 0], [589, 1392, 0], [442, 880, 0], [442, 1020, 1], [442, 1142, 0], [466, 1392, 0], [312, 1182, 0],
  [364, 1248, 0], [343, 1392, 0],
];

const GROOT = ['#20262b', '#6f8f86', '#2e4a63', '#8a5a44', '#4c5d44', '#7a2f2b'];
/** Langs de zuidwand is een strook voor fietsen met kratten en kinderzitjes. */
function losseFietsen(): Kelder['los'] {
  const toeval = maakToeval(33);
  return Array.from({ length: 34 }, (_, i) => i).filter(() => toeval() < 0.7).map((i) => {
    const [x, z] = op(302 + i * 23.4, 1503);
    const kleur = GROOT[i % GROOT.length]!;
    return { id: `los ${i + 1}`, type: 'moederfiets', kleur, houding: { x, y: 0, z, hoek: -Math.PI / 2, stijging: 0 } };
  });
}

const raak = (a: Punt, b: Punt) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01;

/** Waar per rij een bord hangt en een cijfer op de vloer staat. */
export const RIJPLEKKEN = GANGEN.map((x, i) => {
  const y = [545, 545, 591, 638, 685, 732, 780, 826, 1132][i]!;
  return { rij: String(i + 1), bord: op(x, y - 28), cijfers: [op(x, y + 14), op(x, 1428)] as const };
});

export function maakHalplan(): Pick<Kelder, 'hal' | 'hoog' | 'glas' | 'wanden' | 'blokken' | 'zuilen' | 'lampen' | 'los'> {
  const zijden = wandzijden(HAL, []);
  const is = ({ van, tot }: { van: Punt; tot: Punt }, a: Punt, b: Punt) => (raak(van, a) && raak(tot, b)) || (raak(van, b) && raak(tot, a));
  const open = (zijde: (typeof zijden)[number]) => is(zijde, VOET[0], VOET[1]) || is(zijde, LOGE[1]!, VOET[0]);
  const oost = (zijde: (typeof zijden)[number]) => is(zijde, HOEKEN[0]!, HOEKEN[1]!);
  return {
    hal: HAL, hoog: HAL_HOOG, blokken: maakBlokken(), los: losseFietsen(),
    glas: zijden.filter(oost), wanden: zijden.filter((zijde) => !open(zijde) && !oost(zijde)),
    zuilen: ZUILEN.map(([x, y, dik]) => ({ plek: op(x, y), straal: dik ? 0.34 : 0.17 })),
    lampen: GANGEN.map((x, i) => ({ van: op(x, 1470), tot: op(x, (REKTOP[i - 1] ?? REKTOP[i]!) - 60) })),
  };
}
