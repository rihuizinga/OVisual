import * as THREE from 'three';
import type { Hindernis } from '../../wereld/typen';
import type { Bouwsel } from '../vorm/bouwsel';
import { PAD_M, rechthoek, REK_DIEP_M, VOORZONE_M, type Maat, type Opstelling } from './opstelling';

export const WAND = 0.12;
const SPULLEN = ['rood', 'accent', 'zwart', 'kunststof'] as const;
/** Zoveel schuift de balie van de voorkant naar binnen. */
export const BALIE_Z = -3.4;

/** Vloer, wanden, plafond, balken en lampen. De voorkant blijft open. */
function bouwRuimte(b: Bouwsel, { breed, diep, hoog }: Maat, { rekken, gangen }: Opstelling) {
  const half = breed / 2;
  b.doos([0, -0.05, diep / 2], [breed, 0.1, diep], 'vloer');
  b.doos([0, hoog + 0.06, diep / 2], [breed, 0.12, diep], 'plafond');
  b.doos([0, hoog / 2, diep - WAND / 2], [breed, hoog, WAND], 'wand');
  b.doos([0, 0.08, diep - WAND - 0.01], [breed, 0.16, 0.02], 'staal');
  for (const kant of [-1, 1]) {
    b.doos([kant * (half - WAND / 2), hoog / 2, diep / 2], [WAND, hoog, diep], 'wand');
    b.doos([kant * (half - WAND - 0.01), 0.08, diep / 2], [0.02, 0.16, diep], 'staal');
    // Witte streep langs het hoofdpad.
    b.doos([kant * (PAD_M - 0.12), 0.003, (diep + VOORZONE_M) / 2], [0.08, 0.004, diep - VOORZONE_M - 0.4], 'streep');
    b.doos([kant * 0.75, hoog - 0.06, diep / 2], [0.1, 0.05, diep - 1], 'lamp');
  }
  for (let v = 3; v < diep; v += 3.15) b.doos([0, hoog - 0.09, v], [breed, 0.18, 0.2], 'plafond');
  for (const { van, tot, voor, achter } of rekken) {
    b.doos([(van + tot) / 2, 0.002, -(voor + achter) / 2], [tot - van, 0.003, REK_DIEP_M], 'schaduw');
  }
  for (const { z, van, tot } of gangen) {
    for (const zij of [-0.55, 0.55]) b.doos([(van + tot) / 2, hoog - 0.05, -z + zij], [tot - van, 0.05, 0.09], 'lamp');
  }
  b.doos([0, hoog - 0.02, 0.12], [breed, 0.36, 0.24], 'accent');
}

/** Ronde kolommen waar twee rekken met de rug naar elkaar staan. */
function bouwKolommen(b: Bouwsel, { hoog }: Maat, { rekken }: Opstelling): Hindernis[] {
  const plekken = new Set(rekken.filter(({ achter, voor }) => achter < voor).map(({ achter }) => achter - 0.04));
  return [...plekken].flatMap((z) => [-1, 1].map((kant): Hindernis => {
    const x = kant * (PAD_M - 0.02);
    b.buis([x, 0, -z], [x, hoog, -z], 0.17, 'wand', 14);
    b.buis([x, 0, -z], [x, 0.9, -z], 0.176, 'accent', 14);
    return { vlak: rechthoek(x - 0.18, z - 0.18, x + 0.18, z + 0.18), van: 0, tot: hoog };
  }));
}

/** Balie van de beheerder: toonbank, scherm, kast met spullen en een stoel. */
export function bouwBalie(b: Bouwsel, { breed, hoog }: Maat): Hindernis[] {
  const links = -breed / 2 + WAND;
  const v = -BALIE_Z;
  const rechts = links + 2.6;
  const midden = (links + rechts) / 2;
  b.doos([midden, 0.5, v - 1], [2.6, 1, 0.08], 'accent');
  b.doos([midden, 1.04, v - 0.92], [2.7, 0.05, 0.62], 'hout');
  b.doos([rechts - 0.04, 0.5, v - 0.3], [0.08, 1, 1.4], 'accent');
  b.doos([rechts - 0.12, 1.04, v - 0.1], [0.5, 0.05, 1.1], 'hout');
  b.doos([midden + 0.35, 1.3, v - 0.86], [0.52, 0.32, 0.03], 'zwart', -0.1);
  b.buis([midden + 0.35, 1.06, v - 0.85], [midden + 0.35, 1.2, v - 0.85], 0.02, 'zwart', 8);
  b.doos([midden + 0.3, 1.075, v - 0.68], [0.42, 0.018, 0.15], 'kunststof');
  // Kast met fietspompjes, bandenplaksets en lampjes.
  b.doos([midden - 0.3, 1.05, v + 1.35], [1.9, 2.1, 0.32], 'wit');
  for (let plank = 0; plank < 4; plank++) {
    b.doos([midden - 0.3, 0.35 + plank * 0.5, v + 1.2], [1.8, 0.03, 0.1], 'staal');
    for (let i = 0; i < 7; i++) {
      const h = 0.12 + ((i * 7 + plank * 3) % 5) * 0.04;
      b.doos([midden - 1.05 + i * 0.25, 0.37 + plank * 0.5 + h / 2, v + 1.16], [0.14, h, 0.08], SPULLEN[(i + plank) % 4]!);
    }
  }
  b.bol([midden, 0.52, v], [0.23, 0.05, 0.23], 'zwart', 12);
  b.buis([midden, 0.05, v], [midden, 0.5, v], 0.03, 'chroom', 8);
  b.doos([midden, 0.85, v + 0.22], [0.42, 0.45, 0.05], 'zwart', 0.1);
  for (const kant of [0, 1, 2, 3, 4]) {
    const hoek = (kant * Math.PI * 2) / 5;
    b.buis([midden, 0.09, v], [midden + Math.sin(hoek) * 0.28, 0.05, v + Math.cos(hoek) * 0.28], 0.018, 'zwart', 5);
  }
  const [voor, achter] = [BALIE_Z + 1.24, BALIE_Z - 1.6];
  return [{ vlak: rechthoek(links, achter, rechts + 0.12, voor), van: 0, tot: Math.min(hoog, 1.3) }];
}

/** Pomp aan een paal, met slang en drukmeter. */
export function pompplek({ breed }: Maat) {
  return { x: breed / 2 - 0.55, y: 0, z: -1.6 };
}

export function bouwPomp(b: Bouwsel, maat: Maat): Hindernis {
  const { x, z } = pompplek(maat);
  const v = -z;
  b.doos([x, 0.02, v], [0.42, 0.04, 0.42], 'staal');
  b.doos([x, 0.62, v], [0.2, 1.2, 0.2], 'accent');
  b.bol([x, 1.24, v], [0.1, 0.05, 0.1], 'accent', 12);
  b.vorm(rond(0.075, 0.03).translate(x - 0.11, 1.0, -v), 'wit');
  b.doos([x - 0.128, 1.02, v], [0.004, 0.05, 0.008], 'rood', 0.5);
  b.bocht([
    [x - 0.1, 0.8, v - 0.03], [x - 0.24, 0.55, v - 0.06], [x - 0.25, 0.25, v], [x - 0.17, 0.2, v + 0.08],
    [x - 0.13, 0.5, v + 0.07], [x - 0.12, 0.72, v + 0.06],
  ], 0.012, 'rubber', 30, 7);
  b.buis([x - 0.12, 0.7, v + 0.06], [x - 0.12, 0.8, v + 0.06], 0.017, 'chroom', 8);
  return { vlak: rechthoek(x - 0.2, z - 0.2, x + 0.2, z + 0.2), van: 0, tot: 1.4 };
}

/** Palen om in te checken, aan weerszijden van het hoofdpad. */
export function paalplekken() {
  return [-1, 1].map((kant) => ({ x: kant * (PAD_M + 0.1), y: 0, z: -0.95 }));
}

export function bouwPalen(b: Bouwsel): Hindernis[] {
  return paalplekken().map(({ x, z }) => {
    b.doos([x, 0.55, -z], [0.16, 1.1, 0.24], 'staal');
    b.doos([x, 1.13, -z - 0.01], [0.17, 0.12, 0.28], 'zwart', 0.35);
    return { vlak: rechthoek(x - 0.12, z - 0.16, x + 0.12, z + 0.16), van: 0, tot: 1.2 };
  });
}

/** De vaste inrichting; geeft terug waar je niet doorheen kunt. */
export function bouwSchil(b: Bouwsel, maat: Maat, opstelling: Opstelling): Hindernis[] {
  const { breed, diep, hoog } = maat;
  const half = breed / 2;
  bouwRuimte(b, maat, opstelling);
  const wanden = [
    rechthoek(-half, -diep, -half + WAND, 0), rechthoek(half - WAND, -diep, half, 0), rechthoek(-half, -diep, half, -diep + WAND),
  ].map((vlak): Hindernis => ({ vlak, van: 0, tot: hoog }));
  return [...wanden, ...bouwKolommen(b, maat, opstelling), ...(breed >= 9 ? bouwBalie(b, maat) : []), bouwPomp(b, maat), ...bouwPalen(b)];
}

/** Rond plaatje dat naar links kijkt. */
function rond(straal: number, dik: number) {
  return new THREE.CylinderGeometry(straal, straal, dik, 20).rotateZ(Math.PI / 2);
}
