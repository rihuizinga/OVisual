import * as THREE from 'three';
import { KRUK_VOOR_M, krukken } from '../indeling';
import { draaiing } from '../indeling/stelsel';
import type { Indeling, Meubel } from '../indeling/typen';
import { hout } from './bordjes';
import { kleur, type Bouwer, type Kleur } from './bouwer';
import type { Werk } from './koeling';
import { serviesbord } from './prenten';
import { stijlVan } from './stijl/stijl';

const [DONKER, STAAL, WIT, STEEN] = [kleur('#24272b'), kleur('#b4babe'), kleur('#ffffff'), kleur('#e8e5df')];
/** Kleuren hout die passen bij de tekening op de tafels. */
const [HOUT, LEER] = [kleur('#a88664'), kleur('#5b4438')];

type Stoelkleur = readonly [romp: Kleur, zitting: Kleur];

interface Stoelen {
  /** Aan welke kanten van de tafel er een stoel staat; anders zit je daar op de bank. */
  kanten: readonly (-1 | 1)[];
  tint: Stoelkleur;
}

const GEWOON: Stoelen = { kanten: [-1, 1], tint: [HOUT, LEER] };

/** In een eethuis staan om en om stoelen in twee kleuren tegenover de bank; ergens anders twee houten aan elke tafel. */
export const stoelkeuze = ({ soort }: Pick<Indeling, 'soort'>) => (nr: number): Stoelen => {
  const { stoelen } = stijlVan(soort);
  if (!stoelen) return GEWOON;
  const tint = kleur(stoelen[nr % 2]!);
  return { kanten: [1], tint: [tint, tint] };
};

/** Schuine poot van boven naar beneden. */
function poot(bouw: Bouwer, van: THREE.Vector3, naar: THREE.Vector3, straal = 0.013) {
  const lijn = naar.clone().sub(van);
  const vorm = new THREE.CylinderGeometry(straal, straal * 0.75, lijn.length(), 5, 1, true)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), lijn.normalize()))
    .translate(...van.clone().add(naar).multiplyScalar(0.5).toArray());
  bouw.neem(vorm, DONKER);
}

/** Stoel met een ronde zitting en een gebogen rugleuning; `kant` is waar de rug zit. */
function stoel(bouw: Bouwer, x: number, z: number, kant: number, [houten, leer]: Stoelkleur) {
  bouw.neem(new THREE.CylinderGeometry(0.2, 0.185, 0.035, 14).translate(x, 0.45, z), houten);
  bouw.neem(new THREE.CylinderGeometry(0.17, 0.185, 0.02, 14).translate(x, 0.476, z), leer);
  const leuning = new THREE.TorusGeometry(0.2, 0.013, 4, 10, 2.3).rotateZ(-1.15).rotateX(-Math.PI / 2).scale(1, 6.5, 1);
  bouw.neem(leuning.rotateY(kant > 0 ? 0 : Math.PI).translate(x, 0.75, z), houten);
  const punt = (px: number, y: number, pz: number) => new THREE.Vector3(x + px, y, z + pz);
  for (const pz of [-1, 1]) {
    poot(bouw, punt(kant * 0.13, 0.45, pz * 0.12), punt(kant * 0.2, 0, pz * 0.17));
    poot(bouw, punt(-kant * 0.13, 0.45, pz * 0.12), punt(-kant * 0.18, 0, pz * 0.17));
    poot(bouw, punt(kant * 0.17, 0.72, pz * 0.1), punt(kant * 0.15, 0.45, pz * 0.1), 0.01);
  }
}

/** Rond tafeltje met twee stoelen. */
export function bouwTafel({ bouw }: Werk, { breed, diep, hoog, x, z, hoek }: Meubel, { kanten, tint }: Stoelen) {
  bouw.zet(x, 0, z, draaiing(hoek));
  const midden = diep / 2;
  bouw.buis([0, 0, midden], 0.2, 0.02, DONKER, 14);
  bouw.buis([0, 0.02, midden], 0.028, hoog - 0.05, DONKER, 8);
  bouw.neem(new THREE.CylinderGeometry(breed / 2, breed / 2 - 0.012, 0.03, 20).translate(0, hoog - 0.015, midden), HOUT);
  for (const kant of kanten) stoel(bouw, kant * 0.56, midden, kant, tint);
}

/** Hetzelfde zitje van ver weg: zelfde maten en kleuren, een fractie van de driehoeken. */
export function bouwTafelVer({ bouw }: Werk, { breed, diep, hoog, x, z, hoek }: Meubel, { kanten, tint }: Stoelen) {
  bouw.zet(x, 0, z, draaiing(hoek));
  const midden = diep / 2;
  const pootje = (px: number, pz: number, dik: number, tot: number) =>
    bouw.doos({ op: [px, 0, pz], maat: [dik, tot, dik], kleur: DONKER, zonder: ['onder', 'boven'] });
  pootje(0, midden, 0.055, hoog - 0.03);
  bouw.neem(new THREE.CircleGeometry(0.2, 10).rotateX(-Math.PI / 2).translate(0, 0.02, midden), DONKER);
  bouw.neem(new THREE.CylinderGeometry(breed / 2, breed / 2, 0.03, 10).translate(0, hoog - 0.015, midden), HOUT);
  for (const kant of kanten) {
    const stoelX = kant * 0.56;
    bouw.doos({ op: [stoelX, 0.44, midden], maat: [0.34, 0.045, 0.34], kleur: tint[1] });
    bouw.doos({ op: [stoelX + kant * 0.18, 0.67, midden], maat: [0.03, 0.17, 0.34], kleur: tint[0] });
    for (const px of [-0.15, 0.17]) for (const pz of [-0.14, 0.14]) pootje(stoelX + kant * px, midden + pz, 0.022, px > 0 ? 0.67 : 0.44);
  }
}

/** Lange smalle tafel aan het raam, met krukken eraan. */
export function bouwBar({ bouw, vel }: Werk, meubel: Meubel) {
  const { breed, diep, hoog, x, z, hoek } = meubel;
  bouw.zet(x, 0, z, draaiing(hoek));
  const nerf = hout(vel);
  bouw.doos({ op: [0, hoog - 0.045, diep / 2], maat: [breed, 0.045, diep], kleur: WIT, beeld: { boven: nerf, voor: nerf, achter: nerf } });
  const poten = Math.max(2, Math.round(breed / 1.5) + 1);
  for (let i = 0; i < poten; i++) {
    const px = (i / (poten - 1) - 0.5) * (breed - 0.12);
    bouw.doos({ op: [px, 0, diep / 2], maat: [0.035, hoog - 0.045, 0.035], kleur: DONKER, zonder: ['onder', 'boven'] });
    bouw.doos({ op: [px, 0, diep / 2], maat: [0.05, 0.015, diep - 0.04], kleur: DONKER, zonder: ['onder'] });
  }
  for (const rechts of krukken(meubel)) {
    const plek = [rechts, 0, KRUK_VOOR_M] as const;
    bouw.buis(plek, 0.19, 0.018, DONKER, 14);
    bouw.buis([rechts, 0.018, KRUK_VOOR_M], 0.022, 0.66, DONKER, 8);
    bouw.neem(new THREE.CylinderGeometry(0.17, 0.155, 0.055, 14).translate(rechts, 0.7, KRUK_VOOR_M), LEER);
    bouw.neem(new THREE.TorusGeometry(0.15, 0.011, 4, 14).rotateX(-Math.PI / 2).translate(rechts, 0.27, KRUK_VOOR_M), STAAL);
  }
}

/** Kastje waar je suiker, deksels en servetten pakt. */
export function bouwServies({ bouw, gloed, vel }: Werk, meubel: Meubel) {
  const { breed, diep, hoog, x, z, hoek } = meubel;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const nerf = hout(vel, true);
  const kast = { voor: nerf, links: nerf, rechts: nerf };
  bouw.doos({ op: [0, 0.07, diep / 2], maat: [breed, hoog - 0.1, diep - 0.03], kleur: WIT, beeld: kast, zonder: ['onder', 'achter'] });
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed - 0.06, 0.07, diep - 0.08], kleur: DONKER, zonder: ['onder'] });
  bouw.doos({ op: [0, hoog - 0.03, diep / 2], maat: [breed + 0.02, 0.03, diep], kleur: STEEN });
  bouw.doos({ op: [0, 0.09, diep - 0.012], maat: [0.006, hoog - 0.16, 0.004], kleur: DONKER });
  const op = (dx: number, dz: number, boven: number, onder: number, h: number, tint: string, y = hoog) =>
    bouw.neem(new THREE.CylinderGeometry(boven, onder, h, 10).translate(dx, y + h / 2, dz), kleur(tint));
  // Suikerpot met schenktuit, potje lepeltjes, stapels deksels en servetten.
  op(-0.3, 0.2, 0.038, 0.045, 0.13, '#f5f3ee');
  op(-0.3, 0.2, 0.012, 0.04, 0.045, '#b4babe', hoog + 0.13);
  op(-0.17, 0.17, 0.04, 0.034, 0.1, '#3a2b22');
  for (let i = 0; i < 5; i++) op(-0.17 + (i - 2) * 0.012, 0.17 + (i % 2) * 0.016, 0.003, 0.003, 0.17, '#d9b98c');
  for (const [dx, stapel] of [[0, 9], [0.11, 6]] as const) {
    for (let i = 0; i < stapel; i++) op(dx, 0.18, 0.042, 0.045, 0.011, i % 2 ? '#2b2b2e' : '#3b3b40', hoog + i * 0.013);
  }
  bouw.doos({ op: [0.3, hoog, 0.2], maat: [0.15, 0.08, 0.15], kleur: kleur('#8a6a4a'), zonder: ['onder'] });
  bouw.doos({ op: [0.3, hoog + 0.03, 0.2], maat: [0.13, 0.07, 0.13], kleur: kleur('#f7f3ea'), zonder: ['onder'] });
  gloed.paneel([-0.36, 0.36], [hoog + 0.34, hoog + 0.52], 0.012, kleur('#ffffff', 0.8), serviesbord(vel));
}
