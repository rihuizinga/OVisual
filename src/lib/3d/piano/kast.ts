import { doos, stang, voegSamen, zacht, type Verf, type Vorm } from '../station/basis/vormen';
import { MAAT, WITTE } from './maten';
import { BANDEN, BANDWIT, PIANOBLAUW } from './opdruk';

const BLAUW: Verf = { kleur: PIANOBLAUW, ruw: 0.32 };
const WIT: Verf = { kleur: BANDWIT, ruw: 0.32 };
const ZWART: Verf = { kleur: '#121214', ruw: 0.34 };
const METAAL: Verf = { kleur: '#b9bdc2', ruw: 0.32, metaal: 0.8 };
const RUBBER: Verf = { kleur: '#74787d', ruw: 0.8 };
const MESSING: Verf = { kleur: '#c9a24a', ruw: 0.3, metaal: 0.75 };
const VILT: Verf = { kleur: '#8e1f2b', ruw: 0.95 };
const STOF: Verf = { kleur: '#1b1b1e', ruw: 0.9 };

const BINNEN = MAAT.breed - 0.1;
/** De kast staat op wielen. De vloer van de hal ligt zelf ook iets hoger dan nul. */
const [BODEM, VLOER, WIEL_R] = [0.14, 0.032, 0.05];
const MIDDEN = MAAT.achter + MAAT.kastDiep / 2;
const ZIJ = MAAT.breed / 2;
const paar = (maak: (kant: -1 | 1) => Vorm[]) => ([-1, 1] as const).flatMap(maak);

/** Blauwe kast met een donkere deksel, en twee witte banden die helemaal rondlopen. */
function romp(): Vorm[] {
  const { breed, hoog, kastDiep: diep } = MAAT;
  return [
    doos([breed, hoog - 0.03 - BODEM, diep], [0, BODEM, MIDDEN], BLAUW),
    zacht([breed + 0.05, 0.03, diep + 0.06], [0, hoog - 0.03, MIDDEN + 0.01], ZWART, 0.01),
    ...BANDEN.onder.map((onder) => doos([breed + 0.003, BANDEN.hoog, diep + 0.003], [0, onder, MIDDEN], WIT)),
  ];
}

/** Metalen handgreep boven aan elke zijkant, om de piano te kunnen rijden. */
const grepen = (): Vorm[] =>
  paar((kant) => {
    const [y, x, uit] = [BANDEN.onder[1] + BANDEN.hoog / 2, kant * ZIJ, kant * (ZIJ + 0.04)];
    const eind = [MIDDEN - 0.075, MIDDEN + 0.075] as const;
    return [
      stang([uit, y, eind[0]], [uit, y, eind[1]], 0.009, METAAL, 10),
      ...eind.flatMap((z) => [
        stang([x, y, z], [uit, y, z], 0.009, METAAL, 10),
        doos([0.008, 0.05, 0.03], [x + kant * 0.004, y - 0.025, z], METAAL),
      ]),
    ];
  });

/** Zwenkwiel: een plaatje, een vork en een grijs wiel. */
function wiel(x: number, z: number): Vorm[] {
  const as = VLOER + WIEL_R;
  return [
    doos([0.07, 0.008, 0.07], [x, BODEM - 0.008, z], METAAL),
    ...[-1, 1].map((kant) => doos([0.005, 0.062, 0.034], [x + kant * 0.021, as - 0.012, z], METAAL)),
    stang([x - 0.016, as, z], [x + 0.016, as, z], WIEL_R, RUBBER, 18),
    stang([x - 0.026, as, z], [x + 0.026, as, z], 0.013, METAAL, 10),
  ];
}

/** Twee zwarte voorpoten onder het toetsendeel, en vier wielen. */
const onderstel = (): Vorm[] =>
  paar((kant) => {
    const x = kant * (ZIJ - 0.045);
    return [
      doos([0.07, 0.5 - 0.03, 0.07], [x, BODEM, 0.285], ZWART),
      doos([0.07, 0.05, 0.24], [x, BODEM, 0.16], ZWART),
      ...wiel(x, 0.285),
      ...wiel(x, MAAT.achter + 0.06),
    ];
  });

/** Waar de toetsen in liggen: bodem, voorlijst, blokken aan de zijkant, de open klep en het rode vilt erachter. */
function toetsenbak(): Vorm[] {
  const klavier = WITTE.length * MAAT.witBreed;
  const blok = (BINNEN - klavier) / 2;
  const voor = MAAT.scharnier + MAAT.witLang;
  return [
    // Smalle blauwe lijst, met daarop de zwarte bak.
    doos([MAAT.breed, 0.035, 0.3], [0, 0.59, 0.19], BLAUW),
    doos([MAAT.breed, 0.06, 0.3], [0, 0.625, 0.19], ZWART),
    doos([BINNEN, 0.018, 0.26], [0, 0.685, 0.17], ZWART),
    doos([BINNEN, 0.04, 0.02], [0, 0.68, voor + 0.013], ZWART),
    doos([BINNEN, 0.06, 0.09], [0, 0.7, 0.085], ZWART),
    doos([MAAT.breed, 0.21, 0.012], [0, 0.75, MAAT.achter + MAAT.kastDiep + 0.006], ZWART),
    doos([BINNEN, 0.15, 0.018], [0, 0.835, 0.068], ZWART, { draai: [-9, 0, 0] }),
    doos([klavier, 0.006, 0.012], [0, MAAT.toets + 0.004, MAAT.scharnier - 0.008], VILT),
    ...paar((kant) => [
      zacht([blok, 0.055, 0.17], [kant * (klavier + blok) / 2, 0.69, 0.215], ZWART, 0.01),
      zacht([0.05, 0.15, 0.3], [kant * (ZIJ - 0.025), 0.67, 0.19], ZWART, 0.014),
    ]),
  ];
}

const pedalen = (): Vorm[] =>
  [-0.11, 0, 0.11].flatMap((x) => [
    zacht([0.045, 0.014, 0.13], [x, 0.15, 0.095], MESSING, 0.006),
    doos([0.052, 0.034, 0.008], [x, 0.142, 0.046], MESSING),
  ]);

/** Inklapbare kruk: een zwart kussen op twee gekruiste poten, met een voetbalk links en rechts. */
function kruk(): Vorm[] {
  const [z, half, onder, boven] = [MAAT.kruk, 0.24, VLOER + 0.018, MAAT.zit - 0.095];
  const balk = (x: number, y: number, lang: number) => stang([x, y, z - lang / 2], [x, y, z + lang / 2], 0.015, ZWART, 8);
  return [
    zacht([0.62, 0.08, 0.34], [0, MAAT.zit - 0.08, z], STOF, 0.03),
    ...paar((kant) => [
      balk(kant * half, onder, 0.36),
      balk(kant * half, boven, 0.28),
      ...[z - 0.09, z + 0.09].map((zij) => {
        const poot = zij + kant * 0.012;
        return stang([kant * half, onder, poot], [-kant * half, boven, poot], 0.013, ZWART, 8);
      }),
    ]),
    stang([0, (onder + boven) / 2, z - 0.12], [0, (onder + boven) / 2, z + 0.12], 0.01, METAAL, 8),
  ];
}

/** Kast en kruk in één vorm; de toetsen zitten er los in. */
export const maakKast = (): Vorm => voegSamen([...romp(), ...grepen(), ...onderstel(), ...toetsenbak(), ...pedalen(), ...kruk()]);
