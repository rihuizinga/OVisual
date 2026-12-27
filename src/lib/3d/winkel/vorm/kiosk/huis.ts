import * as THREE from 'three';
import { winkelmerk } from '../../../merken/winkels';
import { PERRONKIOSK } from '../../indeling/perronkiosk';
import { affiche, eigenHout } from '../bordjes';
import { Bouwer, kleur, type Kleur } from '../bouwer';
import { Vel } from '../vel';

const { breed: BREED, diep: DIEP } = PERRONKIOSK;
/** Dikte van de wand, tot waar het luik open is, en de band met de naam daarboven. */
const [WAND_M, LUIK_HOOG_M, BAND_M] = [0.07, 2.3, 0.56];
/** Zo ver steekt het dak uit, en zo dik is het. */
const [UIT_M, DAK_M] = [0.25, 0.1];
const PLINT_M = 0.16;
const [WIT, PANEEL, DONKER, STAAL] = [kleur('#ffffff'), kleur('#efeae1'), kleur('#26292d'), kleur('#a9afb4')];
const LAMP = kleur('#fff0d2', 1.5);
const LAMEL_M = 0.09;
const [BINNEN, BALIE] = [kleur('#cdbb9d', 0.75), kleur('#b08a5c')];
const ACHTER_M = 0.02;

const [X, Z0, Z1] = [BREED / 2 + WAND_M, -DIEP - WAND_M, 0.02];
const [LANG, MIDDEN, BOVEN] = [Z1 - Z0, (Z0 + Z1) / 2, LUIK_HOOG_M + BAND_M];

/** Vier kanten met hun draai: de voorkant met het luik, twee lange zijden en de rug. */
const KANTEN = [
  { x: 0, z: Z1, draai: 0, breed: X * 2, voor: true }, { x: X, z: MIDDEN, draai: Math.PI / 2, breed: LANG, voor: false },
  { x: -X, z: MIDDEN, draai: -Math.PI / 2, breed: LANG, voor: false }, { x: 0, z: Z0, draai: Math.PI, breed: X * 2, voor: false },
] as const;

interface Kwast {
  bouw: Bouwer;
  gloed: Bouwer;
  vel: Vel;
}

/** De naam op een band rondom, van binnen verlicht. Zonder logo staat er gewoon de naam. */
function naamband({ gloed, vel }: Kwast, breed: number, vlak: string, naam: string) {
  const merk = winkelmerk(naam);
  const logo = vel.beeld('naam', 768, 144, (stift, b, h) => {
    stift.fillStyle = vlak;
    stift.fillRect(0, 0, b, h);
    if (merk) return merk.teken(stift, b, h);
    Object.assign(stift, { fillStyle: '#ffffff', font: `800 ${h * 0.6}px sans-serif`, textAlign: 'center', textBaseline: 'middle' });
    stift.fillText(naam, b / 2, h / 2);
  });
  const [half, lang] = [breed / 2, (BAND_M * 768) / 144 / 2];
  const deel = Math.min(half, lang / 1.25);
  const [y0, y1] = [LUIK_HOOG_M + 0.06, LUIK_HOOG_M + BAND_M - 0.06];
  gloed.paneel([-half, half], [LUIK_HOOG_M, BOVEN], 0.001, kleur(vlak));
  gloed.paneel([-deel, deel], [y0, y0 + Math.min(y1 - y0, (deel * 2 * 144) / 768)], 0.006, WIT, logo);
}

/** Lange kant of rug: lichte panelen op een houten onderkant, met affiches. */
function wand({ bouw, vel }: Kwast, breed: number, nummer: number) {
  const half = breed / 2;
  bouw.paneel([-half, half], [0, PLINT_M], 0, DONKER);
  const delen = Math.round(breed / 0.95);
  for (let i = 0; i < delen; i++) {
    const [x0, x1] = [-half + (i * breed) / delen, -half + ((i + 1) * breed) / delen];
    bouw.paneel([x0, x1], [PLINT_M, 0.95], 0, WIT, eigenHout(vel, { x: i, z: nummer }));
    bouw.paneel([x0, x1], [0.95, LUIK_HOOG_M], 0, PANEEL);
    bouw.doos({ op: [x1, PLINT_M, 0.004], maat: [0.02, LUIK_HOOG_M - PLINT_M, 0.01], kleur: STAAL, zonder: ['achter', 'onder', 'boven'] });
  }
  bouw.doos({ op: [0, 0.94, 0.01], maat: [breed, 0.03, 0.03], kleur: STAAL, zonder: ['achter'] });
  const [b, h] = [0.78, 1.07];
  const aantal = breed > 3 ? 2 : 1;
  for (let i = 0; i < aantal; i++) {
    const x = (i - (aantal - 1) / 2) * 1.7;
    bouw.doos({ op: [x, 1.08, 0.015], maat: [b + 0.07, h + 0.07, 0.03], kleur: DONKER, zonder: ['achter'] });
    bouw.paneel([x - b / 2, x + b / 2], [1.115, 1.115 + h], 0.032, WIT, affiche(vel, (nummer + i) % 2));
  }
}

/** Stijlen naast het luik, en een lamp onder de band die de toonbank verlicht. */
function luikrand({ bouw, gloed }: Kwast) {
  for (const kant of [-1, 1]) {
    bouw.doos({ op: [kant * (X - 0.05), 0, -0.04], maat: [0.1, LUIK_HOOG_M, 0.1], kleur: DONKER, zonder: ['onder', 'boven'] });
  }
  bouw.doos({ op: [0, LUIK_HOOG_M - 0.05, -0.05], maat: [X * 2, 0.05, 0.1], kleur: DONKER });
  gloed.doos({ op: [0, LUIK_HOOG_M - 0.062, -0.05], maat: [X * 2 - 0.4, 0.012, 0.04], kleur: LAMP, zonder: ['boven'] });
}

/** Van ver weg is de winkel zelf er niet: dan zie je door het luik deze verlichte wanden en een balie, net achter de echte. */
function binnenkant({ bouw, gloed }: Kwast) {
  const [half, rug] = [BREED / 2 + ACHTER_M, -DIEP - ACHTER_M];
  const wanden = [[0, rug, 0, half * 2], [half, -DIEP / 2, -Math.PI / 2, DIEP], [-half, -DIEP / 2, Math.PI / 2, DIEP]] as const;
  for (const [x, z, draai, breed] of wanden) {
    gloed.zet(x, 0, z, draai);
    gloed.paneel([-breed / 2, breed / 2], [0, BOVEN], 0, BINNEN);
  }
  gloed.zet();
  bouw.zet();
  // Links staat de vitrine: daar blijft hij laag, anders steekt hij door het glas.
  for (const [x, breed, hoog] of [[0.34, 1.86, 0.98], [-1, 0.6, 0.45]] as const) {
    bouw.doos({ op: [x, 0, -0.5], maat: [breed, hoog, 0.4], kleur: BALIE, zonder: ['onder', 'achter'] });
  }
}

export interface Kioskvormen {
  vast: THREE.BufferGeometry;
  gloed: THREE.BufferGeometry;
  /** Het rolluik hangt aan de bovenkant: `schaal` 1 in de hoogte is helemaal dicht. */
  luik: THREE.BufferGeometry;
  vel: Vel;
}

/** De buitenkant van een losstaande kiosk. De open kant ligt op z = 0, net als bij elke andere winkel. */
export function bouwKioskhuis(naam: string, vlak: string): Kioskvormen {
  const vel = new Vel(2048, 1024);
  const kwast: Kwast = { bouw: new Bouwer(vel), gloed: new Bouwer(vel), vel };
  KANTEN.forEach(({ x, z, draai, breed, voor }, nummer) => {
    for (const een of [kwast.bouw, kwast.gloed]) een.zet(x, 0, z, draai);
    if (voor) luikrand(kwast);
    else wand(kwast, breed, nummer);
    naamband(kwast, breed, vlak, naam);
  });
  binnenkant(kwast);
  const dak: [number, number, number] = [(X + UIT_M) * 2, DAK_M, LANG + UIT_M * 2];
  kwast.bouw.doos({ op: [0, BOVEN, MIDDEN], maat: dak, kleur: DONKER });
  return { vast: kwast.bouw.maak(), gloed: kwast.gloed.maak(), luik: maakLuik(vel), vel };
}

function maakLuik(vel: Vel) {
  const bouw = new Bouwer(vel);
  const aantal = Math.round(LUIK_HOOG_M / LAMEL_M);
  const [licht, donker]: [Kleur, Kleur] = [kleur('#c3c8cc'), kleur('#8d9499')];
  for (let i = 0; i < aantal; i++) {
    const [y0, y1] = [-(i + 1) / aantal, -i / aantal];
    bouw.paneel([-X + 0.1, X - 0.1], [y0, y1], 0, [donker, donker, licht, licht]);
  }
  return bouw.maak();
}

export const LUIK = { y: LUIK_HOOG_M, z: -0.06 } as const;
/** Dikte en hoogte van de wanden, voor wie eromheen loopt. */
export const HUISWAND = { dik: WAND_M, hoog: BOVEN + DAK_M } as const;
