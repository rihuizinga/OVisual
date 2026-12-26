import * as THREE from 'three';
import { draaiing } from '../indeling/stelsel';
import { kassaRechts, ophaalRechts } from '../indeling/plekken';
import type { Meubel } from '../indeling/typen';
import { plankenVan } from '../indeling/vakken';
import { hout, menubord } from './bordjes';
import { kleur } from './bouwer';
import { BALIESCHERM } from './kassa';
import type { Werk } from './koeling';

const [DONKER, STAAL, STEEN, WIT] = [kleur('#24272b'), kleur('#b4babe'), kleur('#e8e5df'), kleur('#ffffff')];

/** Espressomachine van staal met zetgroepen; onder de linker groep komt je beker te staan. */
export function bouwMachine({ bouw, gloed, tint }: Werk, x: number, y: number, z: number) {
  bouw.doos({ op: [x, y, z - 0.08], maat: [0.72, 0.08, 0.46], kleur: DONKER, zonder: ['onder'] });
  bouw.doos({ op: [x, y + 0.08, z - 0.2], maat: [0.7, 0.3, 0.2], kleur: STAAL, zonder: ['onder'] });
  bouw.doos({ op: [x, y + 0.34, z - 0.09], maat: [0.74, 0.17, 0.44], kleur: kleur(tint, 0.85) });
  bouw.doos({ op: [x, y + 0.505, z - 0.09], maat: [0.7, 0.03, 0.4], kleur: STAAL });
  for (const dx of [-0.18, 0.18]) {
    bouw.buis([x + dx, y + 0.27, z + 0.02], 0.045, 0.075, STAAL);
    bouw.doos({ op: [x + dx, y + 0.27, z + 0.12], maat: [0.028, 0.026, 0.16], kleur: DONKER });
  }
  for (let i = 0; i < 4; i++) bouw.buis([x - 0.25 + i * 0.16, y + 0.535, z - 0.1], 0.04, 0.09, WIT, 8);
  gloed.doos({ op: [x, y + 0.4, z + 0.132], maat: [0.2, 0.05, 0.004], kleur: kleur('#ffe2a8', 1), zonder: ['achter'] });
}

/** Koffieautomaat waar je zelf een beker tapt. */
export function bouwKoffiehoek({ bouw, gloed, vel, tint }: Werk, { breed, diep, x, z, hoek }: Meubel) {
  const nerf = hout(vel);
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed, 0.88, diep], kleur: WIT, beeld: { voor: nerf, links: nerf, rechts: nerf }, zonder: ['onder'] });
  bouw.doos({ op: [0, 0.88, diep / 2 + 0.01], maat: [breed + 0.02, 0.035, diep + 0.02], kleur: STEEN });
  bouw.doos({ op: [0, 0.915, 0.02], maat: [breed, 1.2, 0.04], kleur: kleur(tint, 0.55) });
  bouwMachine({ bouw, gloed, vel, tint }, -breed / 2 + 0.44, 0.915, diep / 2 + 0.06);
  // Stapels bekers en deksels.
  for (let i = 0; i < 2; i++) {
    bouw.neem(new THREE.CylinderGeometry(0.043, 0.036, 0.34, 10).translate(breed / 2 - 0.16 + i * 0.1, 1.085, 0.2), i ? kleur('#f4f2ec') : kleur('#1f6f5c'));
  }
  const kaart = menubord(vel, 'Koffie en thee', ['koffie', 'espresso', 'cappuccino', 'latte', 'thee', 'warmechoco'], tint);
  const b = breed - 0.08;
  const h = b * 0.375;
  gloed.vlak([[-b / 2, 1.62, 0.046], [b / 2, 1.62, 0.046], [b / 2, 1.62 + h, 0.046], [-b / 2, 1.62 + h, 0.046]], kleur('#ffffff', 0.95), kaart);
}

/** Toonbank met kassa; bij een koffiezaak ook de machine en een plek om af te halen. */
export function bouwToonbank(werk: Werk, meubel: Meubel, metMachine: boolean) {
  const { bouw, gloed, vel } = werk;
  const { breed, diep, hoog, x, z, hoek } = meubel;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const nerf = hout(vel);
  const vol = meubel.inhoud ? diep - 0.14 : diep;
  bouw.doos({
    op: [0, 0.08, vol / 2], maat: [breed, hoog - 0.12, vol], kleur: WIT, beeld: { voor: nerf, links: nerf, rechts: nerf, achter: nerf }, zonder: ['onder'],
  });
  bouw.doos({ op: [0, 0, vol / 2], maat: [breed - 0.06, 0.08, vol - 0.06], kleur: DONKER, zonder: ['onder'] });
  bouw.doos({ op: [0, hoog - 0.04, diep / 2], maat: [breed + 0.04, 0.045, diep + 0.05], kleur: STEEN });
  gloed.doos({ op: [0, hoog - 0.056, diep + 0.005], maat: [breed - 0.05, 0.014, 0.02], kleur: kleur('#ffe9c4', 1.15), zonder: ['boven', 'achter'] });
  for (const y of meubel.inhoud ? plankenVan(meubel)!.hoogtes : []) {
    bouw.doos({ op: [0, y - 0.016, diep - 0.02], maat: [breed, 0.014, 0.15], kleur: STEEN, zonder: ['achter'] });
  }
  // Kassascherm op een voetje, en ernaast het pinapparaat.
  const kx = kassaRechts(meubel);
  const { y, z: sz, breed: sb, hoog: sh, helling } = BALIESCHERM;
  bouw.doos({ op: [kx, hoog, sz - 0.09], maat: [0.05, y - hoog + 0.1, 0.04], kleur: DONKER });
  const [bo, bv] = [y + sh + 0.012, sz - Math.sin(helling) * sh - 0.01];
  bouw.vlak([[kx - sb / 2 - 0.012, y - 0.012, sz - 0.004], [kx + sb / 2 + 0.012, y - 0.012, sz - 0.004], [kx + sb / 2 + 0.012, bo, bv], [kx - sb / 2 - 0.012, bo, bv]], DONKER);
  bouw.doos({ op: [kx + 0.24, hoog + 0.005, diep - 0.12], maat: [0.085, 0.045, 0.13], kleur: DONKER, zonder: ['onder'] });
  gloed.vlak([[kx + 0.21, hoog + 0.052, diep - 0.11], [kx + 0.27, hoog + 0.052, diep - 0.11], [kx + 0.27, hoog + 0.052, diep - 0.17], [kx + 0.21, hoog + 0.052, diep - 0.17]],
    kleur('#8fd6b4', 0.9));
  if (metMachine && breed > 1.9) {
    bouwMachine(werk, ophaalRechts(meubel) - 0.62, hoog, diep / 2);
    // Dienblad waar je bestelling klaar komt te staan.
    bouw.doos({ op: [ophaalRechts(meubel), hoog + 0.005, diep / 2 + 0.08], maat: [0.42, 0.014, 0.32], kleur: kleur('#8a6a4a') });
  }
}

/** Glazen toonbank met verlicht brood. Het glas komt er los bij. */
export function bouwVitrine({ bouw, gloed, vel }: Werk, meubel: Meubel) {
  const { breed, diep, hoog, x, z, hoek } = meubel;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const nerf = hout(vel);
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed, 0.58, diep], kleur: WIT, beeld: { voor: nerf, links: nerf, rechts: nerf, achter: nerf }, zonder: ['onder'] });
  bouw.doos({ op: [0, hoog - 0.03, diep / 2], maat: [breed, 0.03, diep], kleur: STAAL });
  bouw.doos({ op: [0, 0.58, 0.02], maat: [breed, hoog - 0.6, 0.02], kleur: kleur('#f2e6cf', 1.1) });
  for (const y of plankenVan(meubel)!.hoogtes) bouw.doos({ op: [0, y - 0.016, diep / 2 - 0.02], maat: [breed - 0.04, 0.014, diep - 0.1], kleur: kleur('#f3eadb', 1.05) });
  for (const kant of [-1, 1]) for (const d of [0.02, diep - 0.02]) bouw.doos({ op: [kant * (breed / 2 - 0.012), 0.58, d], maat: [0.024, hoog - 0.6, 0.024], kleur: STAAL });
  gloed.doos({ op: [0, hoog - 0.05, diep - 0.09], maat: [breed - 0.08, 0.018, 0.035], kleur: kleur('#ffe6b8', 1.35), zonder: ['boven'] });
}

/** Wand achter de balie met planken en het menubord. */
export function bouwAchterwand({ bouw, gloed, vel, tint }: Werk, meubel: Meubel, naam: string, kaart: readonly string[]) {
  const { breed, diep, hoog, x, z, hoek, inhoud } = meubel;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const nerf = hout(vel);
  bouw.doos({ op: [0, 0, 0.02], maat: [breed, hoog, 0.04], kleur: kleur(tint, 0.42), zonder: ['onder'] });
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed, 0.86, diep], kleur: WIT, beeld: { voor: nerf }, zonder: ['onder', 'achter'] });
  bouw.doos({ op: [0, 0.86, diep / 2], maat: [breed, 0.03, diep + 0.02], kleur: STEEN });
  for (const y of inhoud ? plankenVan(meubel)!.hoogtes : []) {
    bouw.doos({ op: [0, y - 0.022, diep / 2], maat: [breed, 0.022, diep - 0.02], kleur: WIT, beeld: { voor: nerf }, zonder: ['achter'] });
    gloed.doos({ op: [0, y + 0.3, 0.06], maat: [breed - 0.1, 0.012, 0.02], kleur: kleur('#ffe2ae', 1.1), zonder: ['achter'] });
  }
  if (kaart.length === 0) return;
  const b = Math.min(breed - 0.1, 2.9);
  const h = b * 0.375;
  const y = inhoud ? hoog + 0.02 : 1.35;
  if (inhoud) return;
  gloed.vlak([[-b / 2, y, 0.05], [b / 2, y, 0.05], [b / 2, y + h, 0.05], [-b / 2, y + h, 0.05]], kleur('#ffffff', 0.95), menubord(vel, naam, kaart, tint));
}

/** Tafeltje met twee stoelen. */
export function bouwTafel({ bouw, vel }: Werk, { breed, diep, hoog, x, z, hoek }: Meubel) {
  bouw.zet(x, 0, z, draaiing(hoek));
  const nerf = hout(vel);
  bouw.buis([0, 0, diep / 2], 0.2, 0.02, DONKER, 14);
  bouw.buis([0, 0.02, diep / 2], 0.028, hoog - 0.05, DONKER, 8);
  bouw.doos({ op: [0, hoog - 0.03, diep / 2], maat: [breed, 0.03, diep], kleur: WIT, beeld: { boven: nerf, voor: nerf, achter: nerf, links: nerf, rechts: nerf } });
  for (const kant of [-1, 1]) {
    const sx = kant * 0.56;
    bouw.doos({ op: [sx, 0.43, diep / 2], maat: [0.38, 0.03, 0.38], kleur: WIT, beeld: { boven: nerf } });
    bouw.doos({ op: [sx + kant * 0.18, 0.46, diep / 2], maat: [0.022, 0.38, 0.36], kleur: WIT, beeld: { links: nerf, rechts: nerf } });
    for (const px of [-0.16, 0.16]) for (const pz of [-0.16, 0.16]) bouw.buis([sx + px, 0, diep / 2 + pz], 0.012, 0.44, DONKER, 5);
  }
}

/** Eten uit de muur: stalen wand met verlichte vakjes. De luikjes zelf bewegen. */
export function bouwLuikwand({ bouw, gloed, tint, vel }: Werk, meubel: Meubel, naam: string) {
  const { breed, diep, hoog, x, z, hoek } = meubel;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const { hoogtes, vak } = plankenVan(meubel)!;
  const aantal = Math.floor(breed / vak + 0.01);
  const [links, onder, boven] = [(-aantal * vak) / 2, hoogtes[0]! - 0.05, hoogtes.at(-1)! + 0.27];
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed, onder, diep], kleur: STAAL, zonder: ['onder'] });
  bouw.doos({ op: [0, onder - 0.02, diep + 0.05], maat: [breed, 0.025, 0.14], kleur: STAAL });
  bouw.doos({ op: [0, boven, diep / 2], maat: [breed, hoog - boven, diep], kleur: DONKER, zonder: ['onder'] });
  gloed.vlak([[-breed / 2, boven + 0.02, diep + 0.006], [breed / 2, boven + 0.02, diep + 0.006], [breed / 2, hoog, diep + 0.006], [-breed / 2, hoog, diep + 0.006]], kleur(tint, 0.9));
  const b = Math.min(breed * 0.8, 2.4);
  const h = Math.min(b * 0.375, hoog - boven - 0.06);
  gloed.vlak([[-b / 2, boven + 0.04, diep + 0.012], [b / 2, boven + 0.04, diep + 0.012], [b / 2, boven + 0.04 + h, diep + 0.012], [-b / 2, boven + 0.04 + h, diep + 0.012]],
    kleur('#ffffff', 0.95), menubord(vel, naam, ['kroket', 'frikandel', 'kaassouffle', 'hamburger'], tint));
  bouw.doos({ op: [0, onder, diep - 0.32], maat: [breed, boven - onder, 0.02], kleur: kleur('#ffdf9e', 1.15) });
  for (let i = 0; i <= aantal; i++) bouw.doos({ op: [links + i * vak, onder, diep - 0.155], maat: [0.022, boven - onder, 0.31], kleur: STAAL });
  for (const y of [...hoogtes.map((een) => een - 0.028), boven - 0.02]) {
    bouw.doos({ op: [0, y, diep - 0.155], maat: [aantal * vak, 0.026, 0.31], kleur: STAAL });
    if (y < boven - 0.05) gloed.doos({ op: [0, y + 0.262, diep - 0.03], maat: [aantal * vak, 0.012, 0.02], kleur: kleur('#ffd58a', 1.3) });
  }
  for (const kant of [-1, 1]) {
    const over = (breed - aantal * vak) / 2;
    if (over > 0.01) bouw.doos({ op: [kant * (breed / 2 - over / 2), onder, diep / 2], maat: [over, boven - onder, diep], kleur: STAAL });
  }
}
