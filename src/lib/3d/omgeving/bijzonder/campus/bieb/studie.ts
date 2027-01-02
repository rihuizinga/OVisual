import type { Maaksel, Verf } from '../maaksel';
import { BALIE, BANKEN, BLADEN, RUGGEN, STUDIE, ZITRIJ } from './meubels';
import { buis, doos, draaivorm, stang, zacht, type Vorm } from '../../../../station/basis/vormen';
import { HAL_Y, plek } from './plan';
import { blok, zet, zuil } from './vormen';

const FIJN: Verf = { kleur: '#e8e5de' };
const POOT: Verf = { kleur: '#72797c', soort: 'staal' };
const RAND: Verf = { kleur: '#242934' };
const ROOD: Verf = { kleur: '#bd1929' };
const LICHT: Verf = { kleur: '#fff2cd', soort: 'lichtband' };
const y = HAL_Y;

const STAAL = { kleur: '#72797c', metaal: 0.8 };
const ZWART = { kleur: '#1d2127' };

/** Licht werkblad met een eiken rand, een kabelgoot met stopcontacten en een onderstel van ronde buis. */
function bladvorm(b: number, d: number): Vorm[] {
  const delen = [
    zacht([b * 2, 0.026, d * 2], [0, 0.729, 0], { kleur: '#ebe9e3' }, 0.01), doos([b * 2 + 0.004, 0.012, d * 2 + 0.004], [0, 0.732, 0],
      { kleur: '#b98c58' }),
    doos([b * 2 - 0.56, 0.004, 0.08], [0, 0.755, 0], STAAL),
  ];
  for (const x of [-0.5, 0.5]) for (const k of [-0.05, 0.05]) delen.push(zacht([0.07, 0.006, 0.05], [x * b + k, 0.757, 0], ZWART, 0.002));
  for (const kant of [-1, 1]) {
    const x = kant * (b - 0.18);
    for (const z of [-d + 0.12, d - 0.12]) {
      delen.push(stang([x, 0.02, z], [x - kant * 0.03, 0.72, z * 0.94], 0.022, STAAL, 10), buis(0.03, 0.02, [x, 0, z], ZWART, 12));
    }
    delen.push(stang([x - kant * 0.03, 0.7, -d + 0.1], [x - kant * 0.03, 0.7, d - 0.1], 0.018, STAAL, 8));
  }
  delen.push(stang([-b + 0.2, 0.69, 0], [b - 0.2, 0.69, 0], 0.018, STAAL, 8));
  return delen;
}

const blad = (maak: Maaksel, u: number, v: number, b: number, d: number) =>
  zet(maak, `blad ${b} ${d}`, () => bladvorm(b, d), [u, v], y, { gloed: 0.36 });

/** Open laptop met toetsen en scherm, en een beker ernaast. Je leest hem vanaf +z. */
const laptopvorm = (): Vorm[] => [
  zacht([0.34, 0.014, 0.235], [0, 0.757, 0], { kleur: '#3a3f46' }, 0.005), doos([0.3, 0.002, 0.1], [0, 0.771, -0.035], ZWART),
  doos([0.11, 0.002, 0.065], [0, 0.771, 0.07], { kleur: '#555b63' }),
  ...[0, 1, 2, 3].map((rij) => doos([0.285, 0.001, 0.016], [0, 0.773, -0.072 + rij * 0.023], { kleur: '#4a5058' })),
  doos([0.34, 0.225, 0.009], [0, 0.882, -0.148], { kleur: '#3a3f46' }, { draai: [-16, 0, 0] }),
  doos([0.316, 0.198, 0.002], [0, 0.884, -0.1425], { kleur: '#a3c8d6' }, { draai: [-16, 0, 0] }),
  doos([0.15, 0.012, 0.001], [-0.06, 0.94, -0.157], { kleur: '#f2f5f4' }, { draai: [-16, 0, 0] }),
  ...[0, 1, 2, 3].map((rij) => doos([0.24 - rij * 0.03, 0.005, 0.001], [-0.02, 0.91 - rij * 0.018, -0.149 + rij * 0.005],
    { kleur: '#4d6b7a' },
    { draai: [-16, 0, 0] })),
  draaivorm([[0, 0.006], [0.03, 0.006], [0.039, 0.09], [0.041, 0.092], [0.041, 0.096], [0.033, 0.004], [0, 0]].toReversed() as [number,
    number][],
    [0.32, 0.755, 0], { kleur: '#efece4' }, 20),
  buis(0.041, 0.008, [0.32, 0.847, 0], { kleur: '#3c2a20' }, 20),
];

const laptop = (maak: Maaksel, u: number, v: number, kant: number) =>
  zet(maak, 'laptop', laptopvorm, [u, v], y, { draai: kant > 0 ? 0 : Math.PI, gloed: 0.36 });

/** Boek met een omslag en een lichte snede, half onder een schrift. */
const boekvorm = (kleur: string) => (): Vorm[] => [
  doos([0.2, 0.004, 0.27], [0, 0.755, 0], { kleur }), doos([0.19, 0.022, 0.26], [0.004, 0.759, 0], { kleur: '#ece6d6' }), doos([0.2,
    0.004, 0.27], [0, 0.781, 0], { kleur }),
  doos([0.006, 0.03, 0.27], [-0.1, 0.755, 0], { kleur }), doos([0.1, 0.001, 0.02], [0, 0.785, -0.07], { kleur: '#e9e4d8' }),
  doos([0.21, 0.006, 0.29], [0.15, 0.755, 0.05], { kleur: '#f2f0ea' }, { draai: [0, 12, 0] }), stang([0.24, 0.767, 0.0], [0.28, 0.767,
    0.13], 0.005, { kleur: '#1c4fa0' }, 8),
];

function schemerlamp(maak: Maaksel, u: number, v: number) {
  const p = plek(u, v);
  zet(maak, 'lampvoet', () => [
    draaivorm([[0, 0], [0.105, 0], [0.105, 0.012], [0.03, 0.03], [0.014, 0.05], [0.013, 0.78], [0, 0.78]], [0, 0.755, 0], STAAL, 24),
  ], [u, v], y);
  maak.kegel(p, [y + 1.27, 0.255], [y + 1.64, 0.238], 32, { kleur: '#fff0d6', soort: 'kap' });
  maak.kegel(p, [y + 1.27, 0.25], [y + 1.3, 0], 32, LICHT);
  maak.kegel(p, [y + 1.64, 0.235], [y + 1.53, 0], 32, { kleur: '#ffcb81', soort: 'kap' });
}

/** Eén plaats van de dubbele bank: zachte kussens met een bies tegen een afgeronde rug. */
const bankdeel = (kleur: string) => (): Vorm[] => [
  zacht([1.084, 1.37, 0.215], [0, 0.11, 0], { kleur }, 0.1),
  ...[-1, 1].flatMap((kant) => [
    zacht([1.086, 0.23, 0.56], [0, 0.11, kant * 0.385], { kleur }, 0.04), zacht([1.07, 0.125, 0.57], [0, 0.335, kant * 0.392], { kleur },
      0.055),
    zacht([1.04, 0.46, 0.11], [0, 0.5, kant * 0.14], { kleur }, 0.05),
  ]),
];

/** Hoge dubbelzijdige bank met een terugliggende plint. */
function bank(maak: Maaksel, u: number, rug: number, { kleur }: Verf) {
  blok(maak, [u, rug], [2.12, 0.57], [y, y + 0.11], POOT);
  for (const du of ZITRIJ) zet(maak, 'bank' + kleur, bankdeel(kleur), [u + du, rug], y, { soort: 'stof', gloed: 0.36 });
}

function werkblok(maak: Maaksel, u: number) {
  RUGGEN.forEach((v, i) => bank(maak, u, v, i === 0 ? ROOD : { kleur: '#30272d' }));
  BLADEN.forEach((v, rij) => {
    for (const kant of [-1, 1]) {
      const x = u + kant * 1.1;
      blad(maak, x, v, 1.092, 0.51);
      if (rij === 1) schemerlamp(maak, x, v);
      laptop(maak, x + kant * 0.55, v + kant * 0.275, kant);
      zet(maak, 'boek blauw', boekvorm('#62778a'), [x - kant * 0.55, v - kant * 0.24], y, { draai: kant > 0 ? 0.2 : 3.3 });
    }
  });
}

export function bouwStudie(maak: Maaksel) {
  for (const u of BANKEN) werkblok(maak, u);
  for (const { u, v, half } of STUDIE) {
    blad(maak, u, v, ...half);
    for (const kant of [-1, 1]) {
      laptop(maak, u - kant * 0.57, v + kant * 0.31, kant);
      zet(maak, 'boek grijs', boekvorm('#546073'), [u + kant * 0.57, v + kant * 0.31], y, { draai: kant > 0 ? -0.1 : 3 });
    }
  }
  // Informatiezuil in de receptie en twee balieschermen.
  const { u, v } = BALIE;
  blok(maak, [u, v], [0.42, 0.42], [y, y + 1.94], { kleur: '#465056' });
  for (const kant of [-1, 1]) {
    blok(maak, [u, v + kant * 0.43], [0.33, 0.015], [y + 1.22, y + 1.8], FIJN);
    const x = u + kant * 1.15;
    zuil(maak, [x, v + 2.37], 0.035, [y + 0.8, y + 1.28], RAND);
    blok(maak, [x, v + 2.37], [0.26, 0.045], [y + 1.09, y + 1.42], RAND);
  }
}
