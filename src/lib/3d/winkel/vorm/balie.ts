import * as THREE from 'three';
import { draaiing } from '../indeling/stelsel';
import { kassaRechts, ophaalRechts } from '../indeling/plekken';
import type { Meubel } from '../indeling/typen';
import { plankenVan } from '../indeling/vakken';
import { eigenHout, menubord } from './bordjes';
import { kleur } from './bouwer';
import { BALIESCHERM } from './kassa';
import type { Werk } from './koeling';
import type { Stijl } from './stijl/stijl';
import { toonbankvoor } from './stijl/wandwerk';

const [DONKER, STAAL, STEEN, WIT] = [kleur('#24272b'), kleur('#b4babe'), kleur('#e8e5df'), kleur('#ffffff')];

/** Waar het koffieapparaat staat: op zijn eigen kastje, of op de toonbank naast het dienblad. */
export const machinePlek = (meubel: Meubel) => (meubel.soort === 'koffie'
  ? { rechts: -meubel.breed / 2 + 0.44, y: 0.915, voor: meubel.diep / 2 + 0.06 }
  : { rechts: meubel.apparaatRechts ? meubel.breed / 2 - 0.39 : ophaalRechts(meubel) - 0.62, y: meubel.hoog, voor: meubel.diep / 2 });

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
export function bouwKoffiehoek({ bouw, gloed, vel, tint }: Werk, meubel: Meubel) {
  const { breed, diep, x, z, hoek } = meubel;
  const machine = machinePlek(meubel);
  const nerf = eigenHout(vel, meubel);
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const hal = { voor: nerf, links: nerf, rechts: nerf };
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed, 0.88, diep], kleur: WIT, beeld: hal, zonder: ['onder'] });
  bouw.doos({ op: [0, 0.88, diep / 2 + 0.01], maat: [breed + 0.02, 0.035, diep + 0.02], kleur: STEEN });
  bouw.doos({ op: [0, 0.915, 0.02], maat: [breed, 1.2, 0.04], kleur: kleur(tint, 0.55) });
  bouwMachine({ bouw, gloed, vel, tint }, machine.rechts, machine.y, machine.voor);
  // Stapels bekers en deksels.
  for (let i = 0; i < 2; i++) {
    const stapel = new THREE.CylinderGeometry(0.043, 0.036, 0.34, 10).translate(breed / 2 - 0.16 + i * 0.1, 1.085, 0.2);
    bouw.neem(stapel, kleur(i ? '#f4f2ec' : '#1f6f5c'));
  }
  const kaart = menubord(vel, 'Koffie en thee', ['koffie', 'espresso', 'cappuccino', 'latte', 'thee', 'warmechoco'], tint);
  const b = breed - 0.08;
  const h = b * 0.375;
  gloed.paneel([-b / 2, b / 2], [1.62, 1.62 + h], 0.046, kleur('#ffffff', 0.95), kaart);
}

/** Toonbank met kassa; bij een koffiezaak ook de machine en een plek om af te halen. */
export function bouwToonbank(werk: Werk, meubel: Meubel, kaart: readonly string[], stijl: Stijl) {
  const { bouw, gloed, vel } = werk;
  const { breed, diep, hoog, x, z, hoek } = meubel;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const nerf = eigenHout(vel, meubel);
  const vol = meubel.inhoud ? diep - 0.14 : diep;
  bouw.doos({
    op: [0, 0.08, vol / 2], maat: [breed, hoog - 0.12, vol], kleur: WIT, zonder: ['onder'],
    beeld: { voor: (!meubel.inhoud && toonbankvoor(vel, stijl)) || nerf, links: nerf, rechts: nerf, achter: nerf },
  });
  bouw.doos({ op: [0, 0, vol / 2], maat: [breed - 0.06, 0.08, vol - 0.06], kleur: DONKER, zonder: ['onder'] });
  bouw.doos({ op: [0, hoog - 0.04, diep / 2], maat: [breed + 0.04, 0.045, diep + 0.05], kleur: kleur(stijl.blad) });
  const rand = { maat: [breed - 0.05, 0.014, 0.02] as const, kleur: kleur('#ffe9c4', 1.15) };
  gloed.doos({ op: [0, hoog - 0.056, diep + 0.005], ...rand, zonder: ['boven', 'achter'] });
  for (const y of meubel.inhoud ? plankenVan(meubel)!.hoogtes : []) {
    bouw.doos({ op: [0, y - 0.016, diep - 0.02], maat: [breed, 0.014, 0.15], kleur: STEEN, zonder: ['achter'] });
  }
  // Kassascherm op een voetje, en ernaast het pinapparaat.
  const kx = kassaRechts(meubel);
  const { y, z: sz, breed: sb, hoog: sh, helling } = BALIESCHERM;
  bouw.doos({ op: [kx, hoog, sz - 0.09], maat: [0.05, y - hoog + 0.1, 0.04], kleur: DONKER });
  const [bo, bv] = [y + sh + 0.012, sz - Math.sin(helling) * sh - 0.01];
  const [sl, sr] = [kx - sb / 2 - 0.012, kx + sb / 2 + 0.012];
  bouw.vlak([[sl, y - 0.012, sz - 0.004], [sr, y - 0.012, sz - 0.004], [sr, bo, bv], [sl, bo, bv]], DONKER);
  bouw.doos({ op: [kx + 0.24, hoog + 0.005, diep - 0.12], maat: [0.085, 0.045, 0.13], kleur: DONKER, zonder: ['onder'] });
  const [pl, pr, py, pv, pa] = [kx + 0.21, kx + 0.27, hoog + 0.052, diep - 0.11, diep - 0.17];
  gloed.vlak([[pl, py, pv], [pr, py, pv], [pr, py, pa], [pl, py, pa]], kleur('#8fd6b4', 0.9));
  if (kaart.length > 0 && breed > 1.9) {
    const machine = machinePlek(meubel);
    if (kaart.includes('koffie')) bouwMachine(werk, machine.rechts, machine.y, machine.voor);
    // Dienblad waar je bestelling klaar komt te staan.
    bouw.doos({ op: [ophaalRechts(meubel), hoog + 0.005, diep / 2 + 0.08], maat: [0.42, 0.014, 0.32], kleur: kleur('#8a6a4a') });
  }
}

/** Glazen toonbank met verlicht brood. Het glas komt er los bij. */
export function bouwVitrine({ bouw, gloed, vel }: Werk, meubel: Meubel) {
  const { breed, diep, hoog, x, z, hoek } = meubel;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const nerf = eigenHout(vel, meubel);
  const rondom = { voor: nerf, links: nerf, rechts: nerf, achter: nerf };
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed, 0.58, diep], kleur: WIT, beeld: rondom, zonder: ['onder'] });
  bouw.doos({ op: [0, hoog - 0.03, diep / 2], maat: [breed, 0.03, diep], kleur: STAAL });
  bouw.doos({ op: [0, 0.58, 0.02], maat: [breed, hoog - 0.6, 0.02], kleur: kleur('#f2e6cf', 1.1) });
  for (const y of plankenVan(meubel)!.hoogtes) {
    bouw.doos({ op: [0, y - 0.016, diep / 2 - 0.02], maat: [breed - 0.04, 0.014, diep - 0.1], kleur: kleur('#f3eadb', 1.05) });
  }
  for (const kant of [-1, 1]) {
    for (const d of [0.02, diep - 0.02]) {
      bouw.doos({ op: [kant * (breed / 2 - 0.012), 0.58, d], maat: [0.024, hoog - 0.6, 0.024], kleur: STAAL });
    }
  }
  gloed.doos({ op: [0, hoog - 0.05, diep - 0.09], maat: [breed - 0.08, 0.018, 0.035], kleur: kleur('#ffe6b8', 1.35), zonder: ['boven'] });
}

/**
 * Werkblad achter de balie. Bij een bakker met planken brood erboven,
 * in een koffiezaak met kopjes en zakken bonen, in een eethuis met bakjes en zakken.
 */
export function bouwAchterwand({ bouw, gloed, vel, tint }: Werk, meubel: Meubel, eethuis: boolean) {
  const { breed, diep, hoog, x, z, hoek, inhoud } = meubel;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const nerf = eigenHout(vel, meubel);
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed, 0.86, diep], kleur: WIT, beeld: { voor: nerf }, zonder: ['onder', 'achter'] });
  bouw.doos({ op: [0, 0.86, diep / 2], maat: [breed, 0.03, diep + 0.02], kleur: STEEN });
  const plank = (y: number, d: number) => {
    bouw.doos({ op: [0, y - 0.022, d / 2], maat: [breed, 0.022, d - 0.02], kleur: WIT, beeld: { voor: nerf }, zonder: ['achter'] });
  };
  if (inhoud) {
    bouw.doos({ op: [0, 0, 0.02], maat: [breed, hoog, 0.04], kleur: kleur(tint, 0.42), zonder: ['onder'] });
    for (const y of plankenVan(meubel)!.hoogtes) {
      plank(y, diep);
      gloed.doos({ op: [0, y + 0.3, 0.06], maat: [breed - 0.1, 0.012, 0.02], kleur: kleur('#ffe2ae', 1.1), zonder: ['achter'] });
    }
    return;
  }
  plank(1.5, 0.24);
  gloed.doos({ op: [0, 1.465, 0.1], maat: [breed - 0.1, 0.01, 0.02], kleur: kleur('#ffd9a0', 1.2), zonder: ['achter', 'boven'] });
  const [zak, pot] = eethuis ? [[kleur(tint), WIT], kleur('#d9c7a4')] : [[kleur('#8a5a34'), kleur('#2f3a35')], kleur('#5a3a24')];
  const [stap, aantal] = [0.13, Math.floor((breed - 0.2) / 0.13)];
  for (let i = 0; i < aantal; i++) {
    const [px, soort] = [-((aantal - 1) * stap) / 2 + i * stap, Math.floor(i / 5) % 3];
    // Om en om vijf kopjes, vijf zakken koffie en vijf potten.
    if (soort === 0) for (const y of [1.5, 1.58]) bouw.buis([px, y, 0.12], 0.04, 0.07, WIT, 8);
    else if (soort === 1) bouw.doos({ op: [px, 1.5, 0.12], maat: [0.1, 0.22, 0.07], kleur: zak[i % 2 ? 0 : 1]! });
    else bouw.buis([px, 1.5, 0.12], 0.05, 0.17, pot, 8);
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
  bouw.paneel([-breed / 2 + 0.06, breed / 2 - 0.06], [0.12, onder - 0.12], diep + 0.006, kleur(tint, 0.6));
  bouw.doos({ op: [0, onder - 0.02, diep + 0.05], maat: [breed, 0.025, 0.14], kleur: STAAL });
  bouw.doos({ op: [0, boven, diep / 2], maat: [breed, hoog - boven, diep], kleur: DONKER, zonder: ['onder'] });
  gloed.paneel([-breed / 2, breed / 2], [boven + 0.02, hoog], diep + 0.006, kleur(tint, 0.9));
  const h = Math.min(0.9, hoog - boven - 0.06);
  const b = Math.min(breed * 0.9, h / 0.375);
  const menu = menubord(vel, naam, ['kroket', 'frikandel', 'kaassouffle', 'hamburger'], tint);
  gloed.paneel([-b / 2, b / 2], [boven + 0.04, boven + 0.04 + h], diep + 0.012, kleur('#ffffff', 0.95), menu);
  bouw.doos({ op: [0, onder, diep - 0.32], maat: [breed, boven - onder, 0.02], kleur: kleur('#ffdf9e', 1.15) });
  for (let i = 0; i <= aantal; i++) {
    bouw.doos({ op: [links + i * vak, onder, diep - 0.155], maat: [0.022, boven - onder, 0.31], kleur: STAAL });
  }
  for (const y of [...hoogtes.map((een) => een - 0.028), boven - 0.02]) {
    bouw.doos({ op: [0, y, diep - 0.155], maat: [aantal * vak, 0.026, 0.31], kleur: STAAL });
    if (y < boven - 0.05) gloed.doos({ op: [0, y + 0.262, diep - 0.03], maat: [aantal * vak, 0.012, 0.02], kleur: kleur('#ffd58a', 1.3) });
  }
  for (const kant of [-1, 1]) {
    const over = (breed - aantal * vak) / 2;
    if (over > 0.01) bouw.doos({ op: [kant * (breed / 2 - over / 2), onder, diep / 2], maat: [over, boven - onder, diep], kleur: STAAL });
  }
}
