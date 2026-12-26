import { bol, meng, vak, verloop, type Stift } from '../product/pen';
import { schrijf, type Beeld, type Vel } from './vel';

/** Glanzende wandtegeltjes in halfsteensverband. */
export const wandtegels = (vel: Vel, tint: string): Beeld => vel.beeld('wandtegels', 192, 192, (stift, b, h) => {
  vak(stift, meng(tint, -0.45), 0, 0, b, h);
  const [breed, hoog] = [b / 3, h / 8];
  for (let rij = 0; rij < 8; rij++) {
    for (let i = -1; i < 4; i++) {
      const [x, y] = [(i + (rij % 2) / 2) * breed, rij * hoog];
      const licht = (((i + 1 + rij * 3) * 7) % 5) * 0.035 - 0.1;
      const glans = verloop(stift, [0, y, 0, y + hoog], meng(tint, 0.16 + licht), meng(tint, licht - 0.04));
      vak(stift, glans, x + 1.2, y + 1.2, breed - 2.4, hoog - 2.4, 1.5);
    }
  }
});

function kopje(stift: Stift, b: number, h: number) {
  vak(stift, '#efe0c8', 0, 0, b, h);
  bol(stift, '#d9a15e', b / 2, h * 0.5, b * 0.36);
  bol(stift, '#fbf6ec', b / 2, h * 0.72, b * 0.3, h * 0.035);
  vak(stift, '#fbf6ec', b * 0.32, h * 0.46, b * 0.36, h * 0.24, b * 0.12);
  bol(stift, '#4b2c1b', b / 2, h * 0.47, b * 0.17, h * 0.024);
  stift.strokeStyle = '#fbf6ec';
  stift.lineWidth = b * 0.035;
  stift.beginPath();
  stift.arc(b * 0.7, h * 0.56, b * 0.07, -1.4, 1.4);
  stift.stroke();
  for (const dx of [-0.07, 0, 0.07]) {
    stift.beginPath();
    stift.moveTo(b * (0.5 + dx), h * 0.42);
    stift.bezierCurveTo(b * (0.44 + dx), h * 0.36, b * (0.56 + dx), h * 0.32, b * (0.5 + dx), h * 0.25);
    stift.stroke();
  }
}

function polder(stift: Stift, b: number, h: number) {
  vak(stift, verloop(stift, [0, 0, 0, h * 0.62], '#e9b872', '#f3dcb4'), 0, 0, b, h);
  bol(stift, '#fff3d4', b * 0.68, h * 0.34, b * 0.12);
  vak(stift, '#7c9a62', 0, h * 0.6, b, h * 0.4);
  for (let i = 0; i < 5; i++) vak(stift, i % 2 ? '#93ad70' : '#6d8b57', 0, h * (0.66 + i * 0.07), b, h * 0.035);
  // Een geel treintje langs de horizon.
  vak(stift, '#f2c230', b * 0.12, h * 0.55, b * 0.6, h * 0.055, b * 0.02);
  for (let i = 0; i < 9; i++) vak(stift, '#2f4668', b * (0.15 + i * 0.062), h * 0.562, b * 0.04, h * 0.02);
  vak(stift, '#4d5a48', 0, h * 0.605, b, h * 0.008);
  for (const x of [0.86, 0.94]) bol(stift, '#56734a', b * x, h * 0.55, b * 0.06, h * 0.06);
}

function aar(stift: Stift, b: number, h: number) {
  vak(stift, '#5b4334', 0, 0, b, h);
  stift.lineWidth = b * 0.014;
  for (const [x, scheef] of [[0.36, -0.1], [0.5, 0], [0.64, 0.1]] as const) {
    stift.strokeStyle = '#e8c078';
    stift.beginPath();
    stift.moveTo(b * 0.5, h * 0.88);
    stift.quadraticCurveTo(b * x, h * 0.6, b * (x + scheef), h * 0.2);
    stift.stroke();
    for (let i = 0; i < 7; i++) {
      const [y, midden] = [h * (0.2 + i * 0.05), b * (x + scheef * (1 - i * 0.13))];
      for (const kant of [-1, 1]) bol(stift, i % 2 ? '#f0cf8e' : '#dfae5c', midden + kant * b * 0.035, y, b * 0.022, h * 0.028, kant * 0.5);
    }
  }
}

const PRENTEN = [kopje, polder, aar];

/** Ingelijste tekening voor aan de muur. */
export const prent = (vel: Vel, nummer: number): Beeld => vel.beeld(`prent ${nummer % 3}`, 200, 260, (stift, b, h) => {
  vak(stift, '#faf7f0', 0, 0, b, h);
  stift.save();
  stift.beginPath();
  stift.rect(b * 0.08, h * 0.07, b * 0.84, h * 0.86);
  stift.clip();
  stift.translate(b * 0.08, h * 0.07);
  PRENTEN[nummer % 3]!(stift, b * 0.84, h * 0.86);
  stift.restore();
});

/** Bordje boven de plek met suiker en deksels. */
export const serviesbord = (vel: Vel): Beeld => vel.beeld('servies', 256, 64, (stift, b, h) => {
  vak(stift, '#2b2622', 0, 0, b, h);
  schrijf(stift, 'Suiker en deksels', [12, 10, b - 24, h - 20], { kleur: '#f4e8d2', dikte: 600 });
});
