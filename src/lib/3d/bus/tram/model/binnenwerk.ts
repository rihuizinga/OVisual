import { buis, doos, zacht, type Verf, type Vorm } from '../../../station/basis/vormen';
import { bandMetDeuren, rondVak, vak, wand } from '../../model/plaat';
import { handstang } from '../../model/stangen';
import { stoel, type Stoelverf } from '../../model/stoelen';
import { BESTUURDER, KNOP_Y, LEZER_Y, lezersIn, palenIn, stoelenIn } from '../inhoud';
import { BAK, BALG_M, BINNEN, CABINE_M, deurenIn, DEUR_BOVEN, HOOG, NEUS_M, VLOER, type Baksoort } from '../maten';
import { ruitenVan } from './romp';

const WAND: Verf = { kleur: '#d5d8d9', ruw: 0.7 };
const PLAFOND: Verf = { kleur: '#e4e6e6', ruw: 0.75 };
const VLOERVERF: Verf = { kleur: '#4b4f55', ruw: 0.9 };
/** Zacht genoeg om niet over het hele beeld uit te stralen. */
const LAMP: Verf = { kleur: '#fff4e0', gloed: 0.36 };
const ROOSTER: Verf = { kleur: '#8d9396', ruw: 0.8 };
const RAND: Verf = { kleur: '#e8b21a', ruw: 0.7 };
const DONKER: Verf = { kleur: '#2a2e33', ruw: 0.8 };
const STAAL: Verf = { kleur: '#b4babe', ruw: 0.3, metaal: 0.5 };
/** Rode bekleding van kunstleer. */
const STOEL: Stoelverf = {
  stof: { kleur: '#a81f25', ruw: 0.55 }, kussen: { kleur: '#8c171d', ruw: 0.55 }, schaal: { kleur: '#3a3f45', ruw: 0.6 }, greep: STAAL,
};

function wanden(soort: Baksoort, kant: 1 | -1): Vorm[] {
  const deuren = deurenIn(soort, kant);
  const [begin, eind] = [soort === 'kop' ? NEUS_M : BALG_M, BAK - BALG_M];
  const grenzen = [begin, ...deuren.flatMap(({ van, tot }) => [van, tot]), eind];
  const onder = Array.from({ length: grenzen.length / 2 }, (_, i) =>
    wand(vak(grenzen[i * 2]!, grenzen[i * 2 + 1]!, VLOER - 0.03, HOOG.plint + 0.02), [], BINNEN + 0.02, 0.02, kant, WAND));
  const ruiten = ruitenVan(soort, kant).map(([a, b]) => rondVak(a, b, HOOG.ruitOnder, HOOG.ruitBoven, 0.06));
  const band = bandMetDeuren([begin, eind], [HOOG.plint + 0.02, HOOG.plafond], deuren, DEUR_BOVEN);
  return [
    ...onder, wand(band, ruiten, BINNEN + 0.02, 0.02, kant, WAND),
    ...deuren.map(({ van, tot }) => doos([0.05, 0.012, tot - van - 0.1], [kant * (BINNEN - 0.05), VLOER, (van + tot) / 2], RAND)),
  ];
}

function schil(soort: Baksoort): Vorm[] {
  const van = soort === 'kop' ? 0.45 : 0;
  const [lang, midden] = [BAK - van, (BAK + van) / 2];
  const licht = soort === 'kop' ? CABINE_M + 0.3 : 0.4;
  return [
    doos([BINNEN * 2, 0.03, lang], [0, VLOER - 0.03, midden], VLOERVERF),
    doos([BINNEN * 2 + 0.04, 0.03, lang], [0, HOOG.plafond, midden], PLAFOND),
    ...[-0.62, 0.62].map((x) => doos([0.11, 0.012, BAK - 0.4 - licht], [x, HOOG.plafond - 0.012, (BAK - 0.4 + licht) / 2], LAMP)),
    zacht([0.6, 0.05, BAK - 1 - licht], [0, HOOG.plafond - 0.045, (BAK - 0.4 + licht) / 2], PLAFOND, 0.02),
    ...[3.2, 5.2, 7].flatMap((z) => [-0.15, -0.05, 0.05, 0.15].map((x) =>
      doos([0.035, 0.006, 0.7], [x, HOOG.plafond - 0.05, z], ROOSTER))),
  ];
}

function stangen(soort: Baksoort): Vorm[] {
  const palen = palenIn(soort);
  const begin = soort === 'kop' ? 2.95 : 0.6;
  return [
    ...palen.map(([x, z]) => buis(0.017, HOOG.plafond - VLOER, [x, VLOER, z], STAAL, 7)),
    ...[-0.42, 0.42].flatMap((x) =>
      handstang({ x, van: begin, tot: 6, hoog: 2.1, plafond: HOOG.plafond, hangt: [4.4] }, STAAL)),
    ...palen.flatMap(([x, z]) => [
      zacht([0.055, 0.12, 0.05], [x, KNOP_Y - 0.06, z], RAND, 0.012),
      ...[-1, 1].map((kant) => zacht([0.034, 0.034, 0.012], [x, KNOP_Y - 0.017, z + kant * 0.026], { kleur: '#c8191f', ruw: 0.4 }, 0.005)),
    ]),
    ...lezersIn(soort).flatMap(([x, z]) => [
      buis(0.02, 1, [x, VLOER, z], STAAL, 7),
      zacht([0.16, 0.24, 0.07], [x, LEZER_Y, z], DONKER, 0.02, { draai: [-25, 0, 0] }),
      zacht([0.12, 0.1, 0.01], [x, LEZER_Y + 0.045, z - 0.055], { kleur: '#1d56a8', ruw: 0.4, gloed: 0.25 }, 0.004, { draai: [-25, 0, 0] }),
    ]),
  ];
}

/** De cabine over de hele breedte, met een wand die boven van glas is. */
function cabine(): Vorm[] {
  const { x, z, zit } = BESTUURDER;
  const wandverf: Verf = { kleur: '#5a6067', ruw: 0.6 };
  return [
    zacht([1.9, 0.5, 0.34], [0, VLOER + 0.1, 0.72], DONKER, 0.06),
    zacht([1.5, 0.14, 0.3], [0, VLOER + 0.6, 0.74], DONKER, 0.05),
    ...[-0.34, 0.34].map((dx) =>
      doos([0.26, 0.17, 0.02], [x + dx, zit + 0.2, 0.72], { kleur: '#3f6f9c', gloed: 0.5 }, { draai: [-20, 0, 0] })),
    doos([0.3, zit - VLOER - 0.12, 0.3], [x, VLOER, z + 0.05], DONKER),
    zacht([0.48, 0.12, 0.46], [x, zit - 0.12, z], DONKER, 0.05),
    zacht([0.46, 0.68, 0.1], [x, zit + 0.38, z + 0.29], DONKER, 0.05, { draai: [10, 0, 0] }),
    zacht([BINNEN * 2, 1, 0.05], [0, VLOER, CABINE_M], wandverf, 0.015),
    doos([BINNEN * 2, 0.35, 0.05], [0, 2.15, CABINE_M], wandverf),
    ...[-1.17, -0.4, 0.4, 1.17].map((px) => doos([0.06, 0.85, 0.05], [px, VLOER + 0.98, CABINE_M], wandverf)),
  ];
}

export const bouwBinnenwerk = (soort: Baksoort): Vorm[] => [
  ...wanden(soort, -1), ...wanden(soort, 1), ...schil(soort), ...stangen(soort), ...(soort === 'kop' ? cabine() : []),
];

/** Wie naar achteren kijkt, krijgt dezelfde stoel omgedraaid. */
export const bouwBankjes = (soort: Baksoort): Vorm[] => stoelenIn(soort).flatMap(({ x, z, vloer, terug }) =>
  (terug ? stoel({ x: -x, z: -z, vloer }, STOEL).map((deel) => deel.rotateY(Math.PI)) : stoel({ x, z, vloer }, STOEL)));
