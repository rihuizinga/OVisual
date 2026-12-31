import type { Maaksel, Verf } from '../maaksel';
import { BALIE, BANKEN, BLADEN, RUGGEN, STUDIE, ZITRIJ } from './meubels';
import { HAL_Y, plek } from './plan';
import { blok, op, zuil } from './vormen';

const FIJN: Verf = { kleur: '#e8e5de' };
const POOT: Verf = { kleur: '#72797c', soort: 'staal' };
const RAND: Verf = { kleur: '#242934' };
const ROOD: Verf = { kleur: '#bd1929' };
const LICHT: Verf = { kleur: '#fff2cd', soort: 'lichtband' };
const y = HAL_Y;

/** Lichte werkbladen met een kabelgoot en een smal onderstel. */
function blad(maak: Maaksel, u: number, v: number, b: number, d: number) {
  blok(maak, [u, v], [b, d], [y + 0.705, y + 0.755], FIJN);
  for (const kant of [-1, 1]) {
    const x = u + (b - 0.18) * kant;
    for (const z of [v - d + 0.12, v + d - 0.12]) zuil(maak, [x, z], 0.036, [y, y + 0.71], POOT);
    maak.staaf(op(plek(x, v - d), y + 0.68), op(plek(x, v + d), y + 0.68), 0.055, POOT);
  }
  blok(maak, [u, v], [b - 0.28, 0.035], [y + 0.755, y + 0.762], POOT);
}

function laptop(maak: Maaksel, u: number, v: number, kant: number) {
  blok(maak, [u, v], [0.18, 0.12], [y + 0.758, y + 0.773], RAND);
  const a = (x: number, h: number, voor: number) => op(plek(u + x, v + kant * (voor - 0.115 - h * 0.22)), y + 0.77 + h);
  maak.vlak([a(-0.18, 0, 0), a(0.18, 0, 0), a(0.18, 0.24, 0), a(-0.18, 0.24, 0)], RAND);
  maak.vlak([a(-0.163, 0.02, 0.006), a(0.163, 0.02, 0.006), a(0.163, 0.22, 0.006), a(-0.163, 0.22, 0.006)],
    { kleur: '#a3c8d6' });
  zuil(maak, [u + 0.32, v], 0.043, [y + 0.755, y + 0.87], FIJN);
}

function schemerlamp(maak: Maaksel, u: number, v: number) {
  const p = plek(u, v);
  zuil(maak, [u, v], 0.1, [y + 0.76, y + 0.78], POOT);
  zuil(maak, [u, v], 0.015, [y + 0.78, y + 1.53], POOT);
  maak.kegel(p, [y + 1.27, 0.255], [y + 1.64, 0.238], 20, { kleur: '#fff0d6', soort: 'kap' });
  maak.kegel(p, [y + 1.27, 0.25], [y + 1.3, 0], 20, LICHT);
  maak.kegel(p, [y + 1.64, 0.235], [y + 1.53, 0], 20, { kleur: '#ffcb81', soort: 'kap' });
}

/** Hoge dubbelzijdige bank met afzonderlijke kussens, een afgeronde rug en een terugliggende plint. */
function bank(maak: Maaksel, u: number, rug: number, stof: Verf) {
  blok(maak, [u, rug], [2.12, 0.57], [y, y + 0.11], POOT);
  for (const du of ZITRIJ) {
    const x = u + du;
    blok(maak, [x, rug], [0.546, 0.108], [y + 0.11, y + 1.37], stof);
    for (const kant of [-1, 1]) {
      const z = rug + kant * 0.385;
      blok(maak, [x, z], [0.546, 0.275], [y + 0.11, y + 0.345], stof);
      blok(maak, [x, z], [0.543, 0.282], [y + 0.35, y + 0.45], stof);
    }
    const punt = (i: number, kant: number) =>
      op(plek(x + kant * 0.546, rug + 0.108 * Math.cos(i)), y + 1.37 + 0.108 * Math.sin(i));
    for (let i = 0; i < 6; i++) {
      const [a, b] = [i * Math.PI / 6, (i + 1) * Math.PI / 6];
      maak.vlak([punt(a, -1), punt(b, -1), punt(b, 1), punt(a, 1)], stof);
      if (i % 2) continue;
      for (const k of [-1, 1]) {
        const midden = op(plek(x + k * 0.546, rug), y + 1.37);
        maak.vlak([midden, punt(a, k), punt(b, k), punt(b + Math.PI / 6, k)], stof);
      }
    }
  }
}

function werkblok(maak: Maaksel, u: number) {
  RUGGEN.forEach((v, i) => bank(maak, u, v, i === 0 ? ROOD : { kleur: '#30272d' }));
  BLADEN.forEach((v, rij) => {
    for (const kant of [-1, 1]) {
      const x = u + kant * 1.1;
      blad(maak, x, v, 1.092, 0.51);
      if (rij === 1) schemerlamp(maak, x, v);
      laptop(maak, x + kant * 0.55, v + kant * 0.275, kant);
      blok(maak, [x - kant * 0.55, v - kant * 0.28], [0.14, 0.098], [y + 0.757, y + 0.78], { kleur: '#62778a' });
    }
  });
}

export function bouwStudie(maak: Maaksel) {
  for (const u of BANKEN) werkblok(maak, u);
  for (const { u, v, half } of STUDIE) {
    blad(maak, u, v, ...half);
    for (const kant of [-1, 1]) {
      laptop(maak, u - kant * 0.57, v + kant * 0.31, kant);
      blok(maak, [u + kant * 0.57, v + kant * 0.31], [0.16, 0.115], [y + 0.756, y + 0.79], { kleur: '#546073' });
    }
  }
  // Informatiezuil in de receptie en twee balieschermen.
  const { u, v } = BALIE;
  blok(maak, [u, v], [0.42, 0.42], [y, y + 1.94], { kleur: '#465056' });
  for (const kant of [-1, 1]) {
    blok(maak, [u, v + kant * 0.43], [0.33, 0.015], [y + 1.22, y + 1.8], FIJN);
    const x = u + kant * 1.15;
    zuil(maak, [x, v + 2.37], 0.035, [y + 0.8, y + 1.28], RAND);
    blok(maak, [x, v + 2.37], [0.26, 0.045], [y + 1.09, y + 1.42], RAND);
  }
}
