import { draaiing } from '../indeling/stelsel';
import type { Meubel, Sluis } from '../indeling/typen';
import { hekjes } from '../indeling/vloer';
import { eigenHout, wijsbord } from './bordjes';
import { kleur } from './bouwer';
import type { Werk } from './koeling';

const [WIT, DONKER, STAAL] = [kleur('#f3f3f0'), kleur('#24272b'), kleur('#a9b0b5')];

/** Waar het scherm zit in een zelfscankassa: onderkant midden, maat en hoe ver het achterover helt. */
export const SCHERM = { y: 1.12, z: 0.2, breed: 0.31, hoog: 0.39, helling: 0.16 };
/** Op een toonbank staat een kleiner scherm, gericht op de klant. */
export const BALIESCHERM = { y: 1.13, z: 0.5, breed: 0.2, hoog: 0.25, helling: 0.3 };

/** Plekken op een zelfscankassa: `x` naar rechts, `voor` vanaf de voorkant naar achteren. */
export const SCANNER = { x: -0.04, y: 0.9, voor: 0.16 };
export const LEZER = { x: 0.29, y: 0.94, voor: 0.17 };
/** Waar het bonnetje uit de kast komt, en hoe breed dat papier is. */
export const GLEUF = { y: 0.968, z: 0.188, breed: 0.075 };

/** Zelfscankassa: tafeltje, scherm op een zuil, scanner, pinapparaat en een plankje voor je spullen. */
export function bouwZelfscan({ bouw, gloed, vel, tint }: Werk, { breed, diep, x, z, hoek }: Meubel) {
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const nerf = eigenHout(vel, { x, z });
  const kast = breed - 0.14;
  const rondom = { voor: nerf, achter: nerf, links: nerf, rechts: nerf };
  bouw.doos({ op: [0, 0, diep / 2], maat: [kast, 0.08, diep - 0.08], kleur: DONKER, zonder: ['onder'] });
  bouw.doos({ op: [0, 0.08, diep / 2], maat: [kast, 0.76, diep - 0.03], kleur: WIT, beeld: rondom, zonder: ['onder'] });
  bouw.doos({ op: [0, 0.84, diep / 2], maat: [kast + 0.03, 0.035, diep], kleur: kleur('#e9e7e2') });
  // Scanner in het blad: donker glas met een rode streep.
  bouw.doos({ op: [-0.04, 0.875, diep - 0.16], maat: [0.24, 0.006, 0.2], kleur: DONKER, zonder: ['onder'] });
  gloed.doos({ op: [-0.04, 0.881, diep - 0.16], maat: [0.19, 0.002, 0.012], kleur: kleur('#ff3b30', 1.2), zonder: ['onder'] });
  // Zuil met het scherm; het beeld zelf komt er los op.
  bouw.doos({ op: [0, 0.875, 0.14], maat: [0.08, 0.36, 0.05], kleur: DONKER, zonder: ['onder'] });
  const { y, z: sz, breed: sb, hoog: sh, helling } = SCHERM;
  const s = Math.sin(helling);
  const [bo, bv] = [y + sh + 0.02, sz - s * sh - 0.012];
  const sr = sb / 2 + 0.02;
  bouw.vlak([[-sr, y - 0.02, sz - 0.004], [sr, y - 0.02, sz - 0.004], [sr, bo, bv], [-sr, bo, bv]], DONKER);
  bouw.doos({ op: [0, y - 0.02, sz - 0.095], maat: [sb + 0.04, sh + 0.04, 0.02], kleur: DONKER });
  // Pinapparaat rechts, met een klein lichtje.
  bouw.doos({ op: [0.29, 0.875, diep - 0.17], maat: [0.09, 0.05, 0.13], kleur: DONKER, zonder: ['onder'] });
  const [pv, pa] = [diep - 0.16, diep - 0.22];
  gloed.vlak([[0.255, 0.927, pv], [0.325, 0.927, pv], [0.325, 0.927, pa], [0.255, 0.927, pa]], kleur('#8fd6b4', 0.9));
  // Lampje bovenop dat laat zien dat hij vrij is.
  bouw.buis([0, 1.53, 0.12], 0.012, 0.16, STAAL, 6);
  gloed.buis([0, 1.69, 0.12], 0.032, 0.07, kleur('#59d98c', 1.1), 10);
  bouwInpakhoek({ bouw, gloed, vel, tint }, kast, diep, { x, z });
}

/** Wat een kassa af maakt: een schot naar de buren, een bonnetje uit de gleuf en papieren tasjes aan een haak. */
function bouwInpakhoek({ bouw, gloed, vel, tint }: Werk, kast: number, diep: number, plek: { x: number; z: number }) {
  const [overeind, papier] = [eigenHout(vel, plek, true), kleur('#c9a06a')];
  const kant = -kast / 2 - 0.02;
  bouw.doos({
    op: [kant, 0, diep / 2 - 0.02], maat: [0.024, 1.3, diep - 0.06], kleur: WIT, zonder: ['onder'],
    beeld: { links: overeind, rechts: overeind, voor: overeind },
  });
  bouw.doos({ op: [kant, 1.3, diep / 2 - 0.02], maat: [0.03, 0.02, diep - 0.05], kleur: kleur(tint, 0.9), zonder: ['onder'] });
  // Bak om je spullen in te zetten, met een donkere bodem.
  bouw.doos({ op: [-0.27, 0.875, diep - 0.18], maat: [0.17, 0.012, 0.26], kleur: STAAL, zonder: ['onder'] });
  bouw.doos({ op: [-0.27, 0.888, diep - 0.18], maat: [0.15, 0.002, 0.24], kleur: DONKER, zonder: ['onder'] });
  // Gleuf onder het scherm; het papier zelf komt er los uit.
  bouw.doos({ op: [0, 0.94, 0.172], maat: [0.13, 0.07, 0.03], kleur: DONKER });
  gloed.doos({ op: [0, 0.985, 0.188], maat: [0.09, 0.004, 0.002], kleur: kleur('#59d98c', 0.9) });
  // Papieren tasjes, plat achter elkaar aan het schot.
  for (let i = 0; i < 3; i++) {
    const x = kant + 0.02 + i * 0.012;
    bouw.doos({ op: [x, 0.98 - i * 0.008, 0.13], maat: [0.006, 0.25, 0.19], kleur: papier });
    bouw.doos({ op: [x, 1.23 - i * 0.008, 0.13], maat: [0.004, 0.045, 0.08], kleur: kleur('#a47b47') });
  }
}

/** Palen met glas ertussen om de hal; de poortjes zelf bewegen en komen er los bij. */
export function bouwHekjes({ bouw, gloed, vel, tint }: Werk, sluis: Sluis, hoog: number) {
  for (const een of [bouw, gloed]) een.zet();
  const palen = new Map<string, readonly [number, number]>();
  for (const [van, tot] of hekjes(sluis)) {
    for (const [px, pz] of [van, tot]) palen.set(`${px.toFixed(2)} ${pz.toFixed(2)}`, [px, pz]);
    const [lx, lz] = [tot[0] - van[0], tot[1] - van[1]];
    bouw.doos({ op: [van[0] + lx / 2, 1.0, van[1] + lz / 2], maat: [Math.abs(lx) || 0.035, 0.035, Math.abs(lz) || 0.035], kleur: STAAL });
    bouw.doos({ op: [van[0] + lx / 2, 0.02, van[1] + lz / 2], maat: [Math.abs(lx) || 0.03, 0.06, Math.abs(lz) || 0.03], kleur: DONKER });
  }
  for (const [px, pz] of palen.values()) bouw.buis([px, 0, pz], 0.027, 1.04, STAAL, 10);
  // Bonscanner op de rechterpaal van de uitgang, met een oogje dat licht geeft.
  const [ux, ub] = sluis.uitgang;
  const paal = ux - ub / 2;
  bouw.doos({ op: [paal, 1.0, sluis.z - 0.03], maat: [0.13, 0.2, 0.09], kleur: DONKER });
  const [ol, or, oz] = [paal + 0.045, paal - 0.045, sluis.z - 0.077];
  gloed.vlak([[ol, 1.05, oz], [or, 1.05, oz], [or, 1.15, oz], [ol, 1.15, oz]], kleur(tint, 1));
  hangWijzer({ bouw, gloed, vel, tint }, ['Ingang', 'Geen uitgang'], sluis.ingang[0], sluis.z, hoog, 1);
  hangWijzer({ bouw, gloed, vel, tint: '#2f8f5b' }, ['Uitgang', 'Alleen uitgang'], ux, sluis.z, hoog, -1);
}

/** Verlicht bordje aan twee draden; `kant` 1 is te lezen vanaf de straat, -1 vanuit de winkel. */
export function hangWijzer(werk: Werk, [voor, achter]: [string, string], x: number, z: number, hoog: number, kant: 1 | -1) {
  const { bouw, gloed, vel, tint } = werk;
  const [b, h, y] = [0.72, 0.18, Math.min(hoog - 0.35, 2.32)];
  for (const een of [bouw, gloed]) een.zet(x, 0, z, kant > 0 ? 0 : Math.PI);
  gloed.paneel([-b / 2, b / 2], [y, y + h], 0.022, kleur('#ffffff', 0.9), wijsbord(vel, voor, tint));
  gloed.zet(x, 0, z, kant > 0 ? Math.PI : 0);
  gloed.paneel([-b / 2, b / 2], [y, y + h], 0.022, kleur('#ffffff', 0.8), wijsbord(vel, achter, tint));
  bouw.doos({ op: [0, y - 0.01, 0], maat: [b + 0.02, h + 0.02, 0.04], kleur: DONKER });
  for (const dx of [-b * 0.4, b * 0.4]) {
    bouw.doos({ op: [dx, y + h, 0], maat: [0.006, hoog - y - h, 0.006], kleur: DONKER, zonder: ['onder', 'boven'] });
  }
}
