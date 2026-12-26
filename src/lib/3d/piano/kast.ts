import { buis, doos, voegSamen, zacht, type Drie, type Verf, type Vorm } from '../station/basis/vormen';
import { ZWART } from '../station/onderdelen/verven';
import { MAAT, WITTE } from './maten';

const NOTEN: Verf = { kleur: '#70492f', ruw: 0.36 };
const PANEEL: Verf = { kleur: '#5d3a25', ruw: 0.4 };
const DONKER: Verf = { kleur: '#3f2616', ruw: 0.4 };
const MESSING: Verf = { kleur: '#c9a24a', ruw: 0.3, metaal: 0.75 };
const VILT: Verf = { kleur: '#8e1f2b', ruw: 0.95 };
const LEER: Verf = { kleur: '#5c1d22', ruw: 0.5 };
const PAPIER: Verf = { kleur: '#f3efe2', ruw: 0.9 };
const INKT: Verf = { kleur: '#4b4a4a', ruw: 0.9 };

const BINNEN = MAAT.breed - 0.1;
const paar = (maak: (kant: -1 | 1) => Vorm[]) => ([-1, 1] as const).flatMap(maak);

function romp(): Vorm[] {
  const diep = 0.34;
  const midden = MAAT.achter + diep / 2;
  const voorkant = MAAT.achter + diep;
  return [
    doos([MAAT.breed, MAAT.hoog - 0.03, diep], [0, 0, midden], NOTEN),
    zacht([MAAT.breed + 0.04, 0.035, diep + 0.05], [0, MAAT.hoog - 0.03, midden + 0.01], NOTEN, 0.012),
    doos([1.3, 0.44, 0.012], [0, 0.13, voorkant], PANEEL),
    doos([0.64, 0.27, 0.012], [-0.335, 0.87, voorkant], PANEEL),
    doos([0.64, 0.27, 0.012], [0.335, 0.87, voorkant], PANEEL),
    ...paar((kant) => [
      doos([0.05, 0.2, 0.3], [kant * (MAAT.breed / 2 - 0.025), 0.61, voorkant + 0.15], NOTEN),
      zacht([0.06, 0.02, 0.31], [kant * (MAAT.breed / 2 - 0.025), 0.805, voorkant + 0.15], NOTEN, 0.008),
      buis(0.024, 0.55, [kant * (MAAT.breed / 2 - 0.04), 0.07, voorkant + 0.25], NOTEN, 12, 0.034),
      zacht([0.07, 0.075, 0.34], [kant * (MAAT.breed / 2 - 0.04), 0, voorkant + 0.14], DONKER, 0.015),
    ]),
  ];
}

/** Waar de toetsen in liggen: bodem, voorlijst, blokken aan de zijkant, de open klep en het rode vilt erachter. */
function toetsenbak(): Vorm[] {
  const klavier = WITTE.length * MAAT.witBreed;
  const blok = (BINNEN - klavier) / 2;
  const voor = MAAT.scharnier + MAAT.witLang;
  return [
    doos([BINNEN, 0.06, 0.29], [0, 0.625, 0.185], NOTEN),
    doos([BINNEN, 0.018, 0.26], [0, 0.685, 0.17], ZWART),
    doos([BINNEN, 0.04, 0.02], [0, 0.68, voor + 0.013], NOTEN),
    doos([BINNEN, 0.06, 0.09], [0, 0.7, 0.085], DONKER),
    doos([BINNEN, 0.15, 0.018], [0, 0.825, 0.062], NOTEN, { draai: [-9, 0, 0] }),
    doos([klavier, 0.006, 0.012], [0, MAAT.toets + 0.004, MAAT.scharnier - 0.008], VILT),
    ...paar((kant) => [zacht([blok, 0.055, 0.17], [kant * (klavier + blok) / 2, 0.69, 0.215], DONKER, 0.01)]),
  ];
}

/** Bladmuziek op de lessenaar: een paar notenbalken, verder niets te lezen. */
function lessenaar(): Vorm[] {
  const schuin: { draai: Drie } = { draai: [-14, 0, 0] };
  const op = (hoog: number, naarVoren = 0): [number, number] => [0.93 + hoog, 0.1 - hoog * 0.249 + naarVoren];
  const blad = (x: number): Vorm[] => {
    const [y, z] = op(0.115, 0.012);
    const balken = [0, 1, 2, 3, 4].map((i) => {
      const [by, bz] = op(0.2 - i * 0.042, 0.0145);
      return doos([0.17, 0.007, 0.001], [x, by, bz], INKT, schuin);
    });
    return [doos([0.21, 0.27, 0.003], [x, y, z], PAPIER, schuin), ...balken];
  };
  const [y, z] = op(0.08);
  return [
    doos([0.72, 0.2, 0.014], [0, y, z], NOTEN, schuin),
    doos([0.72, 0.014, 0.045], [0, 0.94, 0.112], NOTEN),
    ...blad(-0.108),
    ...blad(0.108),
  ];
}

const pedalen = (): Vorm[] =>
  [-0.11, 0, 0.11].flatMap((x) => [
    zacht([0.045, 0.014, 0.13], [x, 0.055, 0.095], MESSING, 0.006),
    doos([0.052, 0.05, 0.008], [x, 0.04, 0.044], MESSING),
  ]);

function kruk(): Vorm[] {
  const z = MAAT.kruk;
  const poten = paar((kant) => [-0.12, 0.12].map((dz) => buis(0.016, 0.36, [kant * 0.26, 0, z + dz], DONKER, 10, 0.024)));
  return [
    zacht([0.62, 0.075, 0.34], [0, MAAT.zit - 0.075, z], LEER, 0.03),
    doos([0.58, 0.05, 0.3], [0, MAAT.zit - 0.115, z], DONKER),
    ...poten,
  ];
}

/** Kast en kruk in één vorm; de toetsen zitten er los in. */
export const maakKast = (): Vorm => voegSamen([...romp(), ...toetsenbak(), ...lessenaar(), ...pedalen(), ...kruk()]);
