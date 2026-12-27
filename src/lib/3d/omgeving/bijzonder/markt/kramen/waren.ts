import {
  DOEK_BLAUW, DONKER_HOUT, DUISTER, GEELGROEN, GRIJS_LAKEN, HOUT, METAAL, OKER, ORGELGROEN, ORGELROOM,
  PIJPHOUT, ROOD, ROOM, UNIFORM, WIT,
} from '../kleuren';
import { CENT_M } from '../tekenPrijs';
import { schrijf } from '../vorm/letters';
import type { Metselaar } from '../vorm/metselaar';
import { STOF, type Plek3, type Stof, type Verf } from '../vorm/typen';
import { blok, opMuur, plaatje, veelhoek, zuil } from '../vorm/vormen';
import { KRAAM, type Soort } from './maten';

const { breed, diep, tafel } = KRAAM;
export const HALF = breed / 2 - 0.05;
const VAK = (breed - 0.3) / 6;
/** Tafel van achter naar voor; de waren liggen schuin, zodat je ze ziet. */
export const [ACHTER, VOOR] = [0.1, 0.85];
const [OP, RAND] = [0.2, 0.045];

const fruit = (kleur: Verf['kleur']): Verf => ({ kleur, stof: STOF.fruit });
const [SINAASAPPEL, PEER, APPEL] = [fruit([202, 112, 44]), fruit([158, 160, 74]), fruit([150, 40, 36])];
const [CITROEN, GROENE_APPEL] = [fruit([206, 172, 66]), fruit([104, 134, 62])];

/** Wat er in de vakken op tafel ligt, van links naar rechts. In het zesde vak staat de weegschaal. */
const KLEUREN: Readonly<Record<Soort, readonly Verf[]>> = {
  groente: [SINAASAPPEL, PEER, APPEL, CITROEN, GROENE_APPEL],
  kaas: [CITROEN, OKER, CITROEN, APPEL, OKER],
  brood: [OKER, PIJPHOUT, HOUT, OKER, PIJPHOUT],
  stof: [DOEK_BLAUW, GRIJS_LAKEN, ROOD, UNIFORM, GEELGROEN],
};
/** Bedragen in centen, geschat; de volgorde is die van de vakken. */
const PRIJZEN: Readonly<Record<Soort, readonly number[]>> = {
  groente: [70, 65, 60, 50, 60], kaas: [500, 700, 550, 600, 750], brood: [350, 250, 100, 300, 275], stof: [500, 750, 995, 650, 500],
};
/** Hele kazen op de plank: geel, met rode was en oud. */
const KAZEN = ([
  [204, 158, 62], [150, 44, 38], [186, 132, 58], [150, 44, 38], [204, 158, 62], [120, 78, 44],
] as const).map((kleur): Verf => ({ kleur, stof: STOF.verf }));
const TEKENING: Readonly<Record<Soort, Stof>> = { groente: STOF.fruit, kaas: STOF.kaas, brood: STOF.brood, stof: STOF.stapel };
/** Geen naam van een echte kraam, maar wat er te koop is. */
const BORD: Readonly<Record<Exclude<Soort, 'stof'>, readonly [tekst: string, verf: Verf]>> = {
  groente: ['FRUIT', ORGELGROEN], kaas: ['KAAS', OKER], brood: ['BROOD', PIJPHOUT],
};

const vakx = (i: number) => (i - 2.5) * VAK;
const alsWaar = ({ kleur }: Verf, soort: Soort): Verf => ({ kleur, stof: TEKENING[soort] });

type Van = readonly [van: number, tot: number];
interface Bak {
  /** Van achter naar voor. */
  z: Van;
  /** Hoogte van de waren, achter en voor. */
  y: Van;
  breed: number;
}

/** Eén lange schuine bak met een rand, verdeeld in vakken met elk een eigen soort waren. */
function bak(m: Metselaar, x0: number, { z: [z0, z1], y: [y0, y1], breed: vak }: Bak, waren: readonly Verf[]) {
  const x1 = x0 + vak * waren.length;
  waren.forEach((verf, i) => {
    const [a, b] = [x0 + i * vak, x0 + (i + 1) * vak];
    m.vlak([[a, y1, z1 - 0.01], [b, y1, z1 - 0.01], [b, y0, z0], [a, y0, z0]], verf);
    // Een schot dat iets boven de waren uitsteekt, zie je van bovenaf als een houten rand.
    if (i) m.vlak([[a - 0.012, y1 + RAND, z1], [a + 0.012, y1 + RAND, z1], [a + 0.012, y0 + RAND, z0], [a - 0.012, y0 + RAND, z0]], HOUT);
  });
  m.vlak([[x0, y1 - 0.09, z1], [x1, y1 - 0.09, z1], [x1, y1 + RAND, z1], [x0, y1 + RAND, z1]], HOUT);
  m.vlak([[x1, y1, z1], [x0, y1, z1], [x0, y1 + RAND, z1], [x1, y1 + RAND, z1]], DONKER_HOUT);
  for (const [x, kant] of [[x0, -1], [x1, 1]] as const) {
    const zij: Plek3[] = [[x, y1 - 0.09, z0], [x, y1 - 0.09, z1], [x, y1 + RAND, z1], [x, y0 + RAND, z0]];
    m.vlak(kant < 0 ? zij : zij.reverse(), HOUT);
  }
}

/** Kaartje of schermpje met een bedrag. */
function prijskaart(m: Metselaar, x: number, y: number, z: number, cent: number, { kleur }: Verf) {
  const [breed, hoog] = [0.1, 0.06];
  const hoeken: Plek3[] = [[x - breed, y - hoog, z], [x + breed, y - hoog, z], [x + breed, y + hoog, z], [x - breed, y + hoog, z]];
  m.vlak(hoeken, { kleur, stof: STOF.prijs }, undefined, [x - cent * CENT_M, y, z]);
}

/** Weegschaal met een schermpje, en ernaast een stapel papieren zakken. */
function weegschaal(m: Metselaar) {
  const x = vakx(5);
  opMuur(m, [x - 0.24, tafel, 0.3], [x, tafel + 0.18, 0.62], METAAL);
  opMuur(m, [x - 0.31, tafel + 0.18, 0.26], [x + 0.07, tafel + 0.21, 0.66], WIT);
  prijskaart(m, x - 0.12, tafel + 0.09, 0.625, 0, DUISTER);
  opMuur(m, [x + 0.11, tafel, 0.36], [x + 0.29, tafel + 0.12, 0.62], ORGELROOM);
}

/** Wat er op tafel ligt, met in elk vak een prijsbordje. */
export function bouwTafel(m: Metselaar, soort: Soort) {
  const waren = KLEUREN[soort].map((verf) => alsWaar(verf, soort));
  bak(m, vakx(0) - VAK / 2, { z: [ACHTER, VOOR], y: [tafel + 0.07 + OP, tafel + 0.07], breed: VAK }, waren);
  waren.forEach((_, i) => {
    const [x, y, z] = [vakx(i) + 0.1 * Math.sin(i * 5), tafel + 0.2, ACHTER + 0.2];
    prijskaart(m, x, y + 0.06, z, PRIJZEN[soort][i]!, WIT);
  });
  weegschaal(m);
}

/** Plank met hele kazen, op hun platte kant. */
function kazenplank(m: Metselaar, wand: number) {
  blok(m, [-1.77, 1.26, wand], [1.77, 1.29, wand + 0.32], HOUT);
  KAZEN.forEach((verf, i) => {
    const kaas = veelhoek(8, 0.15, (i - 2.5) * 0.6, wand + 0.16);
    const hoog = 1.29 + (i % 3 ? 0.1 : 0);
    if (i % 3) zuil(m, kaas, 1.29, 1.38, KAZEN[(i + 3) % KAZEN.length]!, { dek: null });
    zuil(m, kaas, hoog, hoog + 0.09, verf);
  });
}

/** Achter de verkoper: een plank vol waren, een bord met wat er te koop is, en papieren tassen aan een haak. */
export function bouwAchterwand(m: Metselaar, soort: Exclude<Soort, 'stof'>) {
  const [tekst, verf] = BORD[soort];
  const wand = -diep / 2 + 0.03;
  m.vlak([[-0.75, 1.9, wand], [0.75, 1.9, wand], [0.75, 2.26, wand], [-0.75, 2.26, wand]], verf);
  schrijf(m, tekst, { y: 1.98, z: wand + 0.01, hoog: 0.2, dik: 0.17 }, WIT);
  const kleuren = KLEUREN[soort];
  if (soort === 'kaas') kazenplank(m, wand);
  else bak(m, -1.77, { z: [wand, wand + 0.32], y: [1.42, 1.28], breed: 1.18 }, [1, 3, 0].map((i) => alsWaar(kleuren[i]!, soort)));
  for (const kant of [-1, 1]) {
    plaatje(m, kant * 1.45, 0.15, 1.72, 2.08, wand + 0.02, kant < 0 ? HOUT : ORGELGROEN);
    plaatje(m, kant * 1.45, 0.05, 2.08, 2.17, wand + 0.02, ROOM);
  }
}

/** Truien aan een stang achter in de kraam. */
export function bouwKleding(m: Metselaar) {
  blok(m, [-HALF, 1.93, -0.52], [HALF, 1.96, -0.49], METAAL);
  [...KLEUREN.stof, ORGELROOM].forEach((verf, i) => {
    const [x, z] = [vakx(i), -0.5];
    const trui: Plek3[] = [
      [x - 0.17, 1.2, z], [x + 0.17, 1.2, z], [x + 0.17, 1.65, z], [x + 0.29, 1.5, z],
      [x + 0.29, 1.72, z], [x + 0.1, 1.93, z], [x - 0.1, 1.93, z], [x - 0.29, 1.72, z], [x - 0.29, 1.5, z], [x - 0.17, 1.65, z],
    ];
    m.vlak(trui, verf, [[0, 1, 2], [0, 2, 9], [2, 3, 4], [2, 4, 5], [9, 2, 5], [9, 5, 6], [9, 6, 7], [9, 7, 8]]);
  });
}
