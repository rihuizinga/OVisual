import * as THREE from 'three';
import { product, type Schapsoort } from '@/lib/winkel/producten';
import { inWinkel } from '../indeling/stelsel';
import type { Indeling, Winkelsoort } from '../indeling/typen';
import { hout, menubord } from './bordjes';
import { kleur } from './bouwer';
import type { Werk } from './koeling';
import { bouwSpit } from './grill/spit';
import { bouwWandklok } from './grill/wandklok';
import { prent, wandtegels } from './prenten';

const [DONKER, WIT, LAMP] = [kleur('#24272b'), kleur('#ffffff'), kleur('#ffd9a0', 1.6)];
const TEGELVLAK_M = 0.6;
const TEGELS: Partial<Record<Winkelsoort, string>> = { koffie: '#3f6b5c', grill: '#e6ded0' };
const KAPPEN: Partial<Record<Winkelsoort, string>> = { koffie: '#2f3a35', grill: '#26282b' };
const [LAMBRISERING_M, BAND_M] = [1.02, 0.36];

/** Hanglampje: snoer, kap en een warm peertje. */
function hanglamp({ bouw, gloed }: Werk, [x, y, z]: readonly [number, number, number], plafond: number, tint: string) {
  bouw.zet(x, 0, z);
  gloed.zet(x, 0, z);
  bouw.doos({ op: [0, y + 0.2, 0], maat: [0.008, plafond - y - 0.2, 0.008], kleur: DONKER, zonder: ['onder', 'boven'] });
  bouw.neem(new THREE.CylinderGeometry(0.035, 0.16, 0.2, 14, 1, true).translate(0, y + 0.1, 0), kleur(tint));
  gloed.neem(new THREE.CylinderGeometry(0.15, 0.15, 0.004, 14).translate(0, y + 0.012, 0), LAMP);
}

/** Wat er boven een menubord staat, naar het eerste wat erop staat. */
const KOP: Partial<Record<Schapsoort, string>> = { heet: 'Warm', grill: 'Van de grill' };

/** Waar de menuborden hangen, van links naar rechts. */
type Bordvlak = readonly [van: number, tot: number];

/** Tegels over de hele achterwand, met erboven een of twee grote menuborden. */
export function achterwand({ bouw, gloed, vel, tint }: Werk, { diep, breed, hoog, meubels, kaart, soort }: Indeling): Bordvlak | null {
  for (const een of [bouw, gloed]) een.zet();
  const [z, half, boven] = [-diep + 0.045, breed / 2 - 0.03, hoog - 0.04 - BAND_M];
  const tegels = wandtegels(vel, TEGELS[soort] ?? '#d5c5ab');
  const [nx, ny] = [Math.max(1, Math.round((half * 2) / TEGELVLAK_M)), Math.max(1, Math.round(boven / TEGELVLAK_M))];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const [x, y] = [-half + (i * half * 2) / nx, (j * boven) / ny];
      bouw.paneel([x, x + (half * 2) / nx], [y, y + boven / ny], z, kleur('#ffffff', 0.9), tegels);
    }
  }
  const wand = meubels.find((meubel) => meubel.soort === 'achterwand');
  if (!wand) return null;
  const y = wand.inhoud ? wand.hoog + 0.02 : 1.98;
  const h = Math.min(0.78, hoog - 0.12 - y);
  const kaarten = [kaart.slice(0, 6), kaart.slice(6, 12)].filter((lijst) => lijst.length > 0);
  const passen = kaarten.slice(0, Math.max(1, Math.floor(wand.breed / (h / 0.375 + 0.1))));
  passen.forEach((lijst, i) => {
    const b = h / 0.375;
    const x = wand.x + (i - (passen.length - 1) / 2) * (b + 0.08);
    bouw.doos({ op: [x, y - 0.025, z + 0.06], maat: [b + 0.05, h + 0.05, 0.05], kleur: DONKER });
    const beeld = menubord(vel, KOP[product(lijst[0]!).schap] ?? 'Uit de oven', lijst, tint);
    gloed.paneel([x - b / 2, x + b / 2], [y, y + h], z + 0.088, kleur('#ffffff', 0.9), beeld);
  });
  const bordhelft = (passen.length * (h / 0.375 + 0.08)) / 2;
  return [wand.x - bordhelft, wand.x + bordhelft];
}

/** Houten lambrisering en ingelijste prenten langs de zijwanden. */
function zijwanden({ bouw, vel }: Werk, { diep, breed, meubels }: Indeling) {
  const overeind = hout(vel, true);
  const half = breed / 2 - 0.02;
  for (const kant of [-1, 1]) {
    // Met de rug naar de wand: dan is naar rechts voor beide wanden goed te rekenen.
    bouw.zet(kant * half, 0, -diep / 2, (-kant * Math.PI) / 2);
    const delen = Math.max(1, Math.round(diep / 0.8));
    for (let i = 0; i < delen; i++) {
      const [x0, x1] = [(i / delen - 0.5) * diep, ((i + 1) / delen - 0.5) * diep];
      bouw.paneel([x0, x1], [0, LAMBRISERING_M], 0.022, kleur('#b79f8a'), overeind);
    }
    bouw.doos({ op: [0, LAMBRISERING_M, 0.025], maat: [diep, 0.035, 0.045], kleur: kleur('#8a6240'), zonder: ['achter'] });
    const hoge = meubels.filter(({ hoog, x, soort }) =>
      (hoog > 1.2 || soort === 'servies') && Math.sign(x) === kant && Math.abs(x) > half - 0.3);
    const aantal = Math.floor((diep - 1) / 0.95);
    for (let i = 0; i < aantal; i++) {
      const rechts = ((i + 0.5) / aantal - 0.5) * (diep - 1);
      const z = -diep / 2 + kant * rechts;
      if (hoge.some((meubel) => Math.abs(meubel.z - z) < meubel.breed / 2 + 0.38)) continue;
      const [b, h, y] = [0.5, 0.65, 1.32 + (i % 2) * 0.08];
      bouw.doos({ op: [rechts, y, 0.03], maat: [b + 0.04, h + 0.04, 0.03], kleur: DONKER, zonder: ['achter'] });
      bouw.paneel([rechts - b / 2, rechts + b / 2], [y + 0.02, y + 0.02 + h], 0.047, WIT, prent(vel, i + (kant > 0 ? 1 : 0)));
    }
  }
}

/** Plant in een pot, met bladeren die naar buiten buigen. */
function plant({ bouw }: Werk, x: number, z: number, maat: number) {
  bouw.zet(x, 0, z);
  bouw.neem(new THREE.CylinderGeometry(0.17, 0.12, 0.34, 12).scale(maat, maat, maat).translate(0, 0.17 * maat, 0), kleur('#cfc5b4'));
  bouw.neem(new THREE.CylinderGeometry(0.155, 0.155, 0.01, 12).scale(maat, 1, maat).translate(0, 0.342 * maat, 0), kleur('#3a2a1e'));
  for (let i = 0; i < 16; i++) {
    const [om, laag] = [i * 2.4, i / 16];
    const blad = new THREE.SphereGeometry(0.5, 5, 4).scale(0.13, 0.5 - laag * 0.12, 0.025).translate(0, 0.24, 0);
    blad.rotateX(0.95 - laag * 0.8).rotateY(om).translate(0, 0.36 + laag * 0.42, 0).scale(maat, maat, maat);
    bouw.neem(blad, kleur(['#3f7a45', '#4f8f50', '#35683c'][i % 3]!, 0.95));
  }
}

/** Het spit op het werkblad achter de toonbank, en de klok boven de zithoek. */
function maakGrill(werk: Werk, indeling: Indeling) {
  const blad = indeling.meubels.find((meubel) => meubel.soort === 'achterwand');
  if (blad) bouwSpit(werk, blad, blad.breed / 2 - 0.45);
  bouwWandklok(werk, indeling);
}

/** Maakt van een kale ruimte een zaak waar je even wilt zitten. */
export function maakGezellig(werk: Werk, indeling: Indeling) {
  const { meubels, hoog, breed, diep, soort } = indeling;
  const borden = achterwand(werk, indeling);
  zijwanden(werk, indeling);
  const kap = KAPPEN[soort] ?? '#a9835c';
  for (const meubel of meubels) {
    if (!['toonbank', 'vitrine', 'bar', 'tafel'].includes(meubel.soort)) continue;
    const aantal = meubel.soort === 'tafel' ? 1 : Math.max(1, Math.round(meubel.breed / 1.1));
    for (let i = 0; i < aantal; i++) {
      const [x, z] = inWinkel(meubel, ((i + 0.5) / aantal - 0.5) * meubel.breed, meubel.diep / 2);
      // Niet voor een menubord: dat moet je kunnen lezen.
      const voorBord = borden && ['toonbank', 'vitrine'].includes(meubel.soort) && x > borden[0] - 0.4 && x < borden[1] + 0.4;
      if (!voorBord) hanglamp(werk, [x, Math.max(1.95, hoog - 0.66), z], hoog - 0.04, kap);
    }
  }
  if (soort === 'grill') return maakGrill(werk, indeling);
  // Achterin is naast de balie altijd een hoek over.
  const balie = Math.max(...meubels.filter(({ soort: wat }) => wat === 'toonbank').map(({ x, breed: b }) => x + b / 2));
  if (breed / 2 - balie > 0.95) for (const kant of [-1, 1]) plant(werk, kant * (breed / 2 - 0.42), -diep + 0.42, 1.25);
}
