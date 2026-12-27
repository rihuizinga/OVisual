import { buis, doos, stang, zacht, type Drie, type Verf, type Vorm } from '../../station/basis/vormen';
import { ACHTERVLOER, ASSEN, BINNEN, DEUREN, DEUR_BOVEN, HOOG, LANG, TREDEN, VLOER } from './maten';
import { bandMetDeuren, rondVak, vak, wand } from './plaat';
import { ruitenVan } from './romp';
import { handstang } from './stangen';
import { GEEL } from './stoelen';

const WAND: Verf = { kleur: '#c9cdcf', ruw: 0.7 };
const PLAFOND: Verf = { kleur: '#dfe2e2', ruw: 0.75 };
const VLOERVERF: Verf = { kleur: '#4a5058', ruw: 0.9 };
const RAND: Verf = { kleur: '#e8b21a', ruw: 0.7 };
/** Zacht genoeg om niet over het hele beeld uit te stralen. */
const LAMP: Verf = { kleur: '#fff4e0', gloed: 0.36 };
const ROOSTER: Verf = { kleur: '#8d9396', ruw: 0.8 };
const GRIJS: Verf = { kleur: '#565c62', ruw: 0.6 };
const ROOD: Verf = { kleur: '#c8191f', ruw: 0.4 };
const BLAUW: Verf = { kleur: '#1d56a8', ruw: 0.4, gloed: 0.25 };

/** Hier staat een kast over het voorwiel; de achterwielen zitten onder de hoge vloer. */
export const WIELKASTEN = [-1, 1].map((kant) => ({ x: kant * 0.76, z: ASSEN.voor + 0.12, breed: 0.88, lang: 1.05, hoog: 0.62 }));

/** Voor in de middendeur, tegenover: plek voor een rolstoel, met een steun om tegenaan te staan. */
const STEUN = { x: -0.92, z: 4.72 };

/** Staanders van vloer tot plafond, als (x, z, vloer). Ze staan nooit in de weg op het gangpad. */
export const STAANDERS: readonly (readonly [number, number, number])[] = [
  [0.36, 2.12, VLOER], [-0.36, 2.42, VLOER], [0.36, 3.42, VLOER], [-0.36, 4.3, VLOER],
  [0.42, 4.22, VLOER], [0.42, 5.78, VLOER], [-0.42, 5.8, VLOER],
  [0.33, 7.4, ACHTERVLOER], [-0.33, 8.2, ACHTERVLOER],
];
/** Bij elke deur een paal om in en uit te checken. */
export const LEZERS: readonly { x: number; z: number; deur: number }[] = [
  { x: 0.62, z: 2.1, deur: 0 }, { x: 0.8, z: 4.24, deur: 1 }, { x: 0.8, z: 5.76, deur: 1 },
];
export const LEZER_Y = VLOER + 1.02;

function wanden(): Vorm[] {
  return ([-1, 1] as const).flatMap((kant) => {
    const deuren = kant === 1 ? DEUREN : [];
    const grenzen = [0.42, ...deuren.flatMap(({ van, tot }) => [van, tot]), LANG - 0.16];
    const onder = Array.from({ length: grenzen.length / 2 }, (_, i) =>
      wand(vak(grenzen[i * 2]!, grenzen[i * 2 + 1]!, VLOER - 0.03, HOOG.plint + 0.02), [], BINNEN + 0.02, 0.02, kant, WAND));
    const ruiten = ruitenVan(kant).map(([a, b]) => rondVak(a, b, HOOG.ruitOnder, HOOG.ruitBoven, 0.05));
    const band = bandMetDeuren([0.42, LANG - 0.16], [HOOG.plint + 0.02, HOOG.plafond], deuren, DEUR_BOVEN);
    return [...onder, wand(band, ruiten, BINNEN + 0.02, 0.02, kant, WAND)];
  });
}

function vloeren(): Vorm[] {
  const [voor, achter] = [TREDEN.van - 0.35, LANG - 0.14 - TREDEN.tot];
  return [
    doos([BINNEN * 2, 0.03, voor], [0, VLOER - 0.03, 0.35 + voor / 2], VLOERVERF),
    doos([BINNEN * 2, ACHTERVLOER - 0.28, achter], [0, 0.28, TREDEN.tot + achter / 2], VLOERVERF),
    // Twee treden met een gele rand.
    doos([BINNEN * 2, 0.135, 0.3], [0, VLOER, TREDEN.van + 0.15], VLOERVERF),
    doos([BINNEN * 2, 0.27, 0.3], [0, VLOER, TREDEN.van + 0.45], VLOERVERF),
    ...[0, 1, 2].map((i) => doos([0.8, 0.012, 0.04], [0, VLOER + 0.13 * (i + 1) - 0.002, TREDEN.van + 0.02 + 0.3 * i], RAND)),
    ...DEUREN.map(({ van, tot }) => doos([0.05, 0.012, tot - van - 0.1], [BINNEN - 0.05, VLOER, (van + tot) / 2], RAND)),
    ...WIELKASTEN.map(({ x, z, breed, lang, hoog }) => zacht([breed, hoog - VLOER, lang], [x, VLOER, z], GRIJS, 0.04)),
    doos([BINNEN * 2, HOOG.plafond - ACHTERVLOER, 0.03], [0, ACHTERVLOER, LANG - 0.13], WAND),
  ];
}

function plafond(): Vorm[] {
  const lang = LANG - 0.7;
  return [
    doos([BINNEN * 2, 0.03, lang], [0, HOOG.plafond, 0.45 + lang / 2], PLAFOND),
    ...[-1, 1].flatMap((kant) => [
      doos([0.3, 0.1, lang - 1.2], [kant * 1.04, HOOG.plafond - 0.07, 1.4 + (lang - 1.2) / 2], PLAFOND, { draai: [0, 0, kant * 28] }),
      doos([0.11, 0.012, lang - 1.6], [kant * 0.62, HOOG.plafond - 0.012, 1.8 + (lang - 1.6) / 2], LAMP),
    ]),
    // In het midden een luchtkanaal met roosters.
    zacht([0.56, 0.05, lang - 2.4], [0, HOOG.plafond - 0.045, 2.2 + (lang - 2.4) / 2], PLAFOND, 0.02),
    ...[3.1, 4.6, 6.1, 7.6].flatMap((z) => [-0.15, -0.05, 0.05, 0.15].map((x) =>
      doos([0.035, 0.006, 0.62], [x, HOOG.plafond - 0.05, z], ROOSTER))),
  ];
}

/** Een stang hangt voorin en achterin even hoog boven de vloer waar je staat. */
const STANGHOOG = 1.71;
const STANGEN = [
  { van: 2.2, tot: 6, hangt: [4.2], vloer: VLOER }, { van: 6.5, tot: 9, hangt: [7.4], vloer: ACHTERVLOER },
] as const;

function stangen(): Vorm[] {
  return [
    ...STAANDERS.map(([x, z, vloer]) => buis(0.017, HOOG.plafond - vloer, [x, vloer, z], GEEL, 7)),
    ...[-0.36, 0.36].flatMap((x) => STANGEN.flatMap(({ vloer, ...maat }) =>
      handstang({ x, ...maat, hoog: vloer + STANGHOOG, plafond: HOOG.plafond }, GEEL))),
    // De steun in het rolstoelvak en de stang langs het raam.
    zacht([0.42, 0.62, 0.07], [STEUN.x, VLOER + 0.55, STEUN.z - 0.34], { kleur: '#1d3b63', ruw: 0.95 }, 0.03),
    stang([-1.13, VLOER + 0.92, 4.45], [-1.13, VLOER + 0.92, 5.85], 0.016, GEEL, 6),
  ];
}

/** Rode stopknop op een staander, halverwege reikhoogte. */
export const STOPKNOPPEN: readonly Drie[] = STAANDERS.map(([x, z, vloer]) => [x, vloer + 1.22, z]);

function knoppen(): Vorm[] {
  return STOPKNOPPEN.flatMap(([x, y, z]) => [
    zacht([0.055, 0.12, 0.05], [x, y - 0.06, z], { kleur: '#f0c22e', ruw: 0.5 }, 0.012),
    ...[-1, 1].map((kant) => zacht([0.034, 0.034, 0.012], [x, y - 0.017, z + kant * 0.026], ROOD, 0.005)),
  ]);
}

/** Paal met een lezer: donker kastje met een verlicht vlak, schuin naar boven. */
function lezers(): Vorm[] {
  return LEZERS.flatMap(({ x, z }) => [
    buis(0.02, 1.0, [x, VLOER, z], GEEL, 7),
    zacht([0.16, 0.24, 0.07], [x, LEZER_Y, z], { kleur: '#23272c', ruw: 0.4 }, 0.02, { draai: [-25, 0, 0] }),
    zacht([0.12, 0.1, 0.01], [x, LEZER_Y + 0.045, z - 0.055], BLAUW, 0.004, { draai: [-25, 0, 0] }),
  ]);
}

export const bouwInterieur = (): Vorm[] => [...wanden(), ...vloeren(), ...plafond(), ...stangen(), ...knoppen(), ...lezers()];
