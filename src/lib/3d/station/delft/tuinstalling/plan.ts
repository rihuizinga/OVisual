import { linksom, maakToeval, snij, wandzijden, type Blok, type Kelder, type Rijplek, type Zijde, type Zuil } from '../../../fiets';
import type { Punt } from '../../../spoor/spoorpad';
import { HALF_M, hoogteOp, MOND_M, opBaan, plekOp, TUINDEUR } from '../zaal/baan';

/**
 * Stalling 2, onder de tuin achter het oude station. De omtrek volgt de gemeentekaart, de lichtkoepels en de inham van de trap ook;
 * de rijen zijn geschat. Maten: x langs de helling van de uitgang naar het oosten, z haaks daarop naar het zuiden, 0 bij de muur
 * van die helling. Zie `docs/stalling-delft.md`.
 */
export const TUIN_Y = -3.1;
export const HAL_HOOG = 2.72;
const [NUL_V, NUL_U] = plekOp(MOND_M, HALF_M);
const OOST = plekOp(MOND_M - 1, HALF_M);
export const NULPUNT = { v: NUL_V, u: NUL_U, graden: (Math.atan2(OOST[1] - NUL_U, OOST[0] - NUL_V) * 180) / Math.PI };

export const naarHal = ([v, u]: Punt): Punt => {
  const { s, d } = opBaan([v, u]);
  return [MOND_M - s, HALF_M - d];
};
export const naarStation = ([x, z]: Punt): Punt => plekOp(MOND_M - x, HALF_M - z);

/** De zuidwand staat vlak achter de muur van de helling. */
const ZUID_Z = -0.14;
export const NOORD_Z = -59.8;
/** Westrand van zuid naar noord, en de oostrand; de westkant knikt halverwege. */
const WEST: readonly Punt[] = [[-43.2, ZUID_Z], [-31.3, -31.3], [-14.9, NOORD_Z]];
const OOSTRAND: readonly Punt[] = [[15, NOORD_Z], [-7.5, ZUID_Z]];
export const HAL: Punt[] = linksom([...WEST, ...OOSTRAND]);

/** De opening naar het fietspad, van oost naar west, en hoe ver de vloer daarachter nog afloopt. */
export const DEUR_X = [MOND_M - TUINDEUR[0], MOND_M - TUINDEUR[1]] as const;
export const DREMPEL_M = 1.6;
/** Hoogte van het fietspad naast de deur, vanaf de vloer van de hal. */
export const padHoogte = (x: number) => hoogteOp(MOND_M - x) - TUIN_Y;

/** Langs de westwand loopt het plafond schuin af, want daar ligt de rand van de tuin. */
export const SCHUIN = { breed: 4.65, laag: 1.75 } as const;
export const SCHUINE_RAND = WEST.map(([x, z]): readonly [Punt, Punt] => [[x, z], [x + SCHUIN.breed, z]]);

/** Middens van de lichtkoepels op de kaart. */
const KOEPELS: readonly Punt[] = [
  [-63.6, 51], [-68, 85.6], [-67.1, 107.2], [-62, 94.2], [-57.1, 75.7], [-56.3, 97.3], [-51.1, 84.2], [-63.2, 61.8], [-52.5, 46.4],
];

/** De trap aan de noordkant: `x` is het midden. Bovenaan ligt hij open, onder de tuin zit er een dak boven. */
export const TRAP = { x: 11.9, half: 1.2, lengte: 4.9, dicht: 1.9 } as const;
/** Zo ver loopt de vloer boven aan de trap door over de stoep. */
const VOORPLEK_M = 1.3;
export const TRAPVLAK: Punt[] = [
  [TRAP.x - TRAP.half, NOORD_Z + 0.4], [TRAP.x + TRAP.half, NOORD_Z + 0.4],
  [TRAP.x + TRAP.half, NOORD_Z - TRAP.lengte - VOORPLEK_M], [TRAP.x - TRAP.half, NOORD_Z - TRAP.lengte - VOORPLEK_M],
];
/** Opening in de straat boven de trap. */
export const TUINGAT: Punt[] = [
  [TRAP.x - TRAP.half - 0.15, NOORD_Z], [TRAP.x + TRAP.half + 0.15, NOORD_Z],
  [TRAP.x + TRAP.half + 0.15, NOORD_Z - TRAP.lengte], [TRAP.x - TRAP.half - 0.15, NOORD_Z - TRAP.lengte],
].map(([x, z]) => naarStation([x!, z!]));

/** Vanaf de stoep bij het oude station kijk je de trap in. */
export const bijTuintrap = (v: number, u: number) => {
  const [x, z] = naarHal([v, u]);
  return Math.hypot(x - TRAP.x, z - NOORD_Z + TRAP.lengte) < 14;
};

/** Rand van de hal op een lijn van oost naar west. */
const rand = (z: number) => snij(HAL, z)[0]!;
/** Onder deze hoogte heeft het kantoortje een rooster, erboven glas. */
export const KANTOOR_GLAS_M = 0.85;
/** Kantoortje van de beheerder, recht voor de ingang en in het verlengde van de eerste rekken. */
export const KANTOOR: readonly Punt[] = [[-9.8, -4.3], [-9.8, -7.7], [-13.6, -7.7], [-13.6, -4.3]];
/** Tussen de rekken en het kantoortje kun je er net langs. */
const TOT_KANTOOR = -13.6 - 1.1;

const [RIJEN, STEEK_M, GANG_M] = [11, 5.3, 1.95];
/** Ruimte van de wand tot de rekken: links voor losse fietsen en een breed pad, rechts een pad langs de ingang en de trap. */
const [WESTPAD_M, OOSTPAD_M] = [5.7, 3];
const HALF_BLOK = GANG_M / 2 + 1.8;

interface Rij { rij: string; z: number; van: number; tot: number }
/** Rij 1 ligt bij de ingang, rij 11 bij de trap. */
const rijen: readonly Rij[] = Array.from({ length: RIJEN }, (_, i) => {
  const z = -(0.45 + HALF_BLOK + i * STEEK_M);
  const [boven, onder] = [rand(z - HALF_BLOK + 0.05), rand(Math.min(z + HALF_BLOK, -0.2))];
  const oost = i ? Math.min(boven[1], onder[1]) - OOSTPAD_M : TOT_KANTOOR;
  return { rij: String(i + 1), z, van: Math.max(boven[0], onder[0]) + WESTPAD_M, tot: Math.min(oost, TRAP.x - 3) };
});

const maakBlokken = (): Blok[] => rijen.flatMap(({ rij, z, van, tot }, i): Blok[] => {
  const basis = { letter: rij, z, van, gang: GANG_M };
  return [
    // Naast de ingang blijft de zuidwand vrij. De tweede rij staat met zijn rug tegen de eerste, die bij het kantoortje ophoudt.
    { ...basis, tot: [DEUR_X[1] - 1.6, TOT_KANTOOR][i] ?? tot, zijden: [1] },
    { ...basis, tot, zijden: [-1], eerste: 101 },
  ];
});

/** Lichte ronde zuilen, aan het begin van de rekken bij het brede pad en om de acht meter ertussen. */
const zuilen = (): Zuil[] => rijen.slice(0, -1).flatMap(({ z, van, tot }, i): Zuil[] => {
  const lijn = z - STEEK_M / 2;
  const begin = Math.min(van, rijen[i + 1]!.van) - 0.35;
  return (i % 2 ? [0] : [0, 8, 16, 24]).filter((ver) => begin + ver < tot - 1)
    .map((ver) => ({ plek: [begin + ver, lijn], straal: ver ? 0.26 : 0.32 }));
});

const RODE_ZONE = [-20, -31] as const;
/** Zo diep staan fietsen en scooters langs de westwand. */
export const STROOK_M = 2.1;

/** Plekken langs de westwand, met je voorwiel naar de muur; `rood` is waar de scooters horen. */
export const langsWest = (() => {
  const uit: { plek: Punt; muur: Punt; hoek: number; rood: boolean }[] = [];
  for (const [i, tot] of WEST.slice(1).entries()) {
    const van = WEST[i]!;
    const lang = Math.hypot(tot[0] - van[0], tot[1] - van[1]);
    const [dx, dz] = [(tot[0] - van[0]) / lang, (tot[1] - van[1]) / lang];
    // Van binnen naar de muur.
    const uitwaarts: Punt = [dz, -dx];
    for (let m = 1.6; m < lang - 1.2; m += 0.55) {
      const muur: Punt = [van[0] + dx * m, van[1] + dz * m];
      uit.push({
        muur, plek: [muur[0] - uitwaarts[0] * 1.1, muur[1] - uitwaarts[1] * 1.1], hoek: Math.atan2(uitwaarts[0], -uitwaarts[1]),
        rood: muur[1] < RODE_ZONE[0] && muur[1] > RODE_ZONE[1],
      });
    }
  }
  return uit;
})();
export const ROOD: Punt[] = (() => {
  const rood = langsWest.filter((plek) => plek.rood);
  const [a, b] = [rood[0]!, rood.at(-1)!];
  const binnen = ({ muur, plek }: typeof a): Punt => [muur[0] + (plek[0] - muur[0]) * 2, muur[1] + (plek[1] - muur[1]) * 2];
  return [a.muur, b.muur, binnen(b), binnen(a)];
})();

const KLEUREN = ['#17191b', '#24405e', '#17191b', '#6d2323', '#3f5b46', '#8b8f92', '#17191b'];
function losseFietsen(): Kelder['los'] {
  const toeval = maakToeval(2017);
  return langsWest.filter(({ rood }) => !rood).flatMap(({ plek: [x, z], hoek }, i): Kelder['los'] => {
    const [kans, tint] = [toeval(), toeval()];
    if (kans > 0.75) return [];
    const kleur = KLEUREN[Math.floor(tint * KLEUREN.length)]!;
    return [{ id: `los ${i + 1}`, type: i % 9 ? 'stadsfiets' : 'moederfiets', kleur, houding: { x, y: 0.04, z, hoek, stijging: 0 } }];
  });
}

/** Aan beide kanten van elke rij hangt een bord. */
export const RIJPLEKKEN: readonly Rijplek[] = rijen.map(({ rij, z, van, tot }) => ({
  rij, borden: [{ plek: [tot + 1, z], naar: -1 }, { plek: [van - 1, z], naar: 1 }], cijfers: [],
}));

/** Lampen dwars op het gangpad, en lichte naden in het plafond aan weerszijden ervan. */
export const lampen = rijen.flatMap(({ z, van, tot }): Zijde[] => (
  Array.from({ length: Math.floor((tot - van) / 4.2) }, (_, i) => van + 2 + i * 4.2)
    .map((x) => ({ van: [x, z - 0.75], tot: [x, z + 0.75] }))));
export const naden = rijen.flatMap(({ z, van, tot }): Zijde[] =>
  [-1, 1].map((kant) => ({ van: [van - 0.5, z + kant * 1.15], tot: [tot + 0.5, z + kant * 1.15] })));
/** De vloerplaten liggen evenwijdig aan de rekken en het kantoortje, vier stroken per rij. */
export const VOEGEN_Z = rijen.flatMap(({ z }) => [1.5, 0.5, -0.5, -1.5].map((strook) => z + (strook * STEEK_M) / 4));

export type Halplan = Pick<Kelder, 'hal' | 'hoog' | 'plafond' | 'gaten' | 'glas' | 'wanden' | 'blokken' | 'zuilen' | 'lampen' | 'los'>;

export function maakHalplan(): Halplan {
  const [zuidwest, zuidoost, noordwest, noordoost] = [WEST[0]!, OOSTRAND[1]!, WEST[2]!, OOSTRAND[0]!];
  const [links, rechts] = [TRAP.x - TRAP.half, TRAP.x + TRAP.half];
  const isMuur = ({ van, tot }: Zijde) => van[1] === tot[1];
  // De zuid- en noordwand hebben een opening; de hoeken lopen linksom, net als de andere zijden.
  const wanden: Zijde[] = [
    ...wandzijden(HAL, []).filter((zijde) => !isMuur(zijde)),
    { van: noordwest, tot: [links, NOORD_Z] }, { van: [rechts, NOORD_Z], tot: noordoost },
    { van: zuidoost, tot: [DEUR_X[0], ZUID_Z] }, { van: [DEUR_X[1], ZUID_Z], tot: zuidwest },
  ];
  return {
    hal: HAL, hoog: HAL_HOOG, plafond: [...SCHUINE_RAND.map(([, binnen]) => binnen), ...OOSTRAND],
    gaten: KOEPELS.map((plek) => ({ plek: naarHal(plek), straal: 0.98 })),
    glas: [], wanden, blokken: maakBlokken(), zuilen: zuilen(), lampen: [], los: losseFietsen(),
  };
}
