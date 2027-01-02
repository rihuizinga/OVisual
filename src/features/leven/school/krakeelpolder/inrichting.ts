import { draai, type Bouw } from '@/lib/3d/school/bouw';
import { bank, computer, schoolbord, stoel } from '@/lib/3d/school/meubels';
import { bouwAuto } from './buiten';
import { KOZIJN, STAAL, WIT } from '@/lib/3d/school/muren';

const [BLAUW, ROOD, GEEL] = ['#194789', '#dd5438', '#fabb28'];

function werkbank(b: Bouw, x: number, z: number, lang = 3.2, ry = 0) {
  const hier = draai(b, x, z, ry);
  hier.blok(0, 0.9, 0, lang, 0.09, 1, 'hout', true);
  hier.blok(0, 0.42, 0, lang - 0.3, 0.8, 0.8, BLAUW);
  hier.blok(lang / 2 - 0.3, 1.05, 0.3, 0.3, 0.2, 0.34, STAAL);
}

/** Gereedschap op een wand achter de werkbank, langs z. */
function gereedschap(b: Bouw, x: number, z: number, lang: number, kant: number) {
  b.blok(x, 1.9, z, 0.06, 1.2, lang, BLAUW);
  for (let i = 0; i < lang * 2.4; i++) {
    const op = z - lang / 2 + 0.25 + i * 0.4;
    if (op > z + lang / 2 - 0.1) break;
    b.blok(x + kant * 0.06, 1.85, op, 0.05, 0.5, 0.06, i % 2 ? ROOD : GEEL);
    b.blok(x + kant * 0.07, 2.15, op, 0.06, 0.1, i % 3 ? 0.08 : 0.26, '#bfc6c9');
  }
}

/** Kapotte spullen van bezoekers: lamp, broodrooster, stofzuiger of boormachine. */
function kapot(b: Bouw, x: number, z: number, soort: number) {
  if (soort === 0) {
    b.blok(x, 1.02, z, 0.24, 0.05, 0.24, STAAL);
    b.blok(x, 1.25, z, 0.03, 0.5, 0.03, STAAL);
    b.blok(x + 0.08, 1.52, z, 0.24, 0.16, 0.2, '#3a8f6a', false, 0, 0.5);
  } else if (soort === 1) {
    b.blok(x, 1.07, z, 0.34, 0.24, 0.2, '#c8ccce');
    b.blok(x, 1.2, z, 0.26, 0.02, 0.05, STAAL);
  } else if (soort === 2) {
    b.blok(x, 1.08, z, 0.4, 0.26, 0.26, ROOD);
    b.blok(x + 0.3, 1.04, z, 0.3, 0.06, 0.06, STAAL);
  } else {
    b.blok(x, 1.03, z, 0.3, 0.1, 0.1, GEEL);
    b.blok(x - 0.1, 0.99, z + 0.08, 0.07, 0.07, 0.2, STAAL);
  }
}

/** Het lokaal elektrotechniek, op zaterdag het Repair Café. */
function repaircafe(b: Bouw) {
  const banken = [[-1.6, -6.2], [-1.6, -9.2], [-1.6, -12.2], [1.6, -13.2]] as const;
  banken.forEach(([x, z], i) => {
    werkbank(b, x, z, 2.6);
    kapot(b, x - 0.6, z, i);
    kapot(b, x + 0.3, z + 0.1, (i + 2) % 4);
    for (const kant of [-0.6, 0.6]) stoel(b, x + kant, z - 0.95, Math.PI / 2, 'hout', STAAL);
    b.blok(x, 2.5, z, 1.8, 0.06, 0.16, 'licht');
    for (const kant of [-0.8, 0.8]) b.blok(x + kant, 2.95, z, 0.02, 0.9, 0.02, STAAL);
  });
  werkbank(b, 5, -9, 3.6, Math.PI / 2);
  gereedschap(b, 5.68, -9, 3.8, -1);
  b.blok(4.9, 1.24, -9, 0.5, 0.58, 0.95, '#991f34');
  b.blok(4.63, 1.26, -9.15, 0.04, 0.34, 0.5, '#141926');
  b.blok(4.63, 1.24, -8.7, 0.05, 0.16, 0.16, GEEL);
  b.tekst(4.6, 1.27, -9.15, 0.42, 0.16, 'Radio', WIT, '#141926', -Math.PI / 2);
  // Ontvangst met koffie, rechts na de deur.
  b.blok(3.8, 0.5, -3.8, 2.4, 1, 0.7, WIT, true);
  b.blok(3.8, 1.03, -3.8, 2.5, 0.06, 0.8, '#c9a06a');
  b.tekst(3.8, 0.6, -3.43, 1.9, 0.34, 'Welkom', BLAUW, WIT);
  b.blok(4.5, 1.25, -3.8, 0.3, 0.4, 0.3, STAAL);
  for (let i = 0; i < 4; i++) b.blok(3 + i * 0.2, 1.11, -3.7, 0.08, 0.1, 0.08, ['#d9553b', '#3f8fb5', '#e2b21f', '#5d9440'][i]!);
  b.blok(-5.45, 1.8, -3.4, 0.06, 1.1, 2.6, KOZIJN);
  b.tekst(-5.4, 1.9, -3.4, 2.4, 0.4, 'Repair Café', BLAUW, KOZIJN, Math.PI / 2);
  for (const z of [-7.6, -10.6, -14]) {
    b.blok(-3.85, 1.1, z, 0.36, 2.2, 1.1, STAAL, true);
    for (const y of [0.5, 1, 1.5, 2]) for (const d of [-0.32, 0, 0.32]) b.blok(-3.66, y, z + d, 0.08, 0.28, 0.28, d ? BLAUW : GEEL);
  }
}

function hout(b: Bouw) {
  for (const z of [-3.2, -8.4, -11.4]) werkbank(b, -12.4, z, 3.6);
  for (let i = 0; i < 9; i++) b.blok(-15.6, 0.3 + i * 0.12, -4 + (i % 2) * 0.15, 0.7, 0.08, 4.2, 'hout', i === 0);
  b.blok(-12.6, 1.1, -8.4, 0.9, 0.3, 0.3, 'hout');
  b.blok(-11.6, 1.05, -11.4, 0.5, 0.22, 0.14, ROOD);
  gereedschap(b, -15.88, -14, 4, 1);
  // Gemetseld muurtje dat nog niet af is.
  b.blok(-7.6, 0.5, -3.4, 2.4, 1, 0.24, 'baksteen', true);
  b.blok(-8.2, 1.15, -3.4, 1.2, 0.3, 0.24, 'baksteen');
  b.blok(-7, 0.2, -4.4, 0.5, 0.4, 0.5, '#4a4d50', true);
}

function autotechniek(b: Bouw) {
  for (const [x, kleur, hoog] of [[21, '#b9382e', 0], [27.4, '#3d6f9a', 1.1]] as const) {
    const z = -29.5;
    b.blok(x, hoog + 0.62, z, 1.75, 0.6, 4.2, 'geen' + kleur, hoog < 1);
    b.vorm('auto' + kleur, () => bouwAuto(kleur), x, hoog, z, Math.PI / 2);
    for (const kant of [-1.45, 1.45]) {
      b.blok(x + kant, 1.5, z, 0.3, 3, 0.4, GEEL, true);
      b.blok(x + kant * 0.7, hoog + 0.1, z, 0.9, 0.1, 0.16, STAAL);
    }
  }
  for (const z of [-25, -33]) werkbank(b, 30.6, z, 3, Math.PI / 2);
  gereedschap(b, 31.28, -29, 6, -1);
  for (let i = 0; i < 4; i++) b.blok(17.6, 0.15 + i * 0.22, -35.6, 0.7, 0.2, 0.7, '#1c1e20', i === 0, i * 0.5);
}

function metaal(b: Bouw) {
  for (const x of [-20, -16, -12, -8.4]) {
    b.blok(x, 0.55, -27.6, 1.1, 1.1, 1.8, '#4b7a6a', true);
    b.blok(x, 1.3, -27.9, 0.5, 0.5, 1, '#c8ccce');
    b.blok(x, 1.9, -28.2, 0.2, 0.9, 0.2, STAAL);
  }
  for (const x of [-19, -11]) werkbank(b, x, -32.6, 4.4);
  for (let i = 0; i < 5; i++) b.blok(-23.8, 1 + i * 0.35, -30, 0.3, 0.06, 6, STAAL, i === 0);
  for (let i = 0; i < 20; i++) b.blok(-23.75, 1.08 + (i % 5) * 0.35, -30 + (i % 4) * 0.1, 0.06, 0.06, 5.4, '#aeb4b7');
  b.blok(-6.3, 1.6, -31, 0.4, 2, 2.4, '#d9a02c', true);
}

function onderbouw(b: Bouw) {
  const hier = draai(b, 12.8, -0.3, -Math.PI / 2 + Math.PI);
  schoolbord(hier, 0.1, 0, 'Wat ga jij maken?');
  for (let x = 2.8; x < 14; x += 1.7) for (const z of [-3, -0.9, 1.6, 3.6]) if (z < -2 || z > 1) bank(hier, x, z,
    (Math.round(x * 3) + Math.round(z)) % 3 === 0);
  hier.blok(1.3, 0.74, 3.2, 0.7, 0.05, 1.5, 'hout', true);
  computer(hier, 1.25, 3.2, Math.PI);
}

function gang(b: Bouw) {
  for (const van of [18.6, 27]) for (let i = 0; i < 6; i++) {
    b.blok(van + i * 0.5 + 0.3, 0.95, -18.25, 0.46, 1.9, 0.45, i % 3 ? '#7fa6b8' : '#d9b23e', true);
    b.blok(van + i * 0.5 + 0.45, 1.1, -18.5, 0.04, 0.14, 0.03, STAAL);
  }
  b.tekst(5.9, 2.95, -19.3, 3, 0.34, '←  Auto     Metaal  →', WIT, '#1e3f7d');
}

export function inrichting(b: Bouw) {
  repaircafe(b);
  hout(b);
  autotechniek(b);
  metaal(b);
  onderbouw(b);
  gang(b);
}
