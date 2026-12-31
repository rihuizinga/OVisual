import type { Maaksel, Verf } from '../maaksel';
import { BALIE, BANKEN, RUG_V, STUDIE } from './meubels';
import { HAL_Y, plek } from './plan';
import { blok, op, zuil } from './vormen';

const FIJN: Verf = { kleur: '#e5dcc9', soort: 'eiken' };
const POOT: Verf = { kleur: '#72797c', soort: 'staal' };
const RAND: Verf = { kleur: '#242934' };
const ROOD: Verf = { kleur: '#bb2434' };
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
  maak.kegel(p, [y + 1.27, 0.255], [y + 1.64, 0.238], 20, { kleur: '#ffd397', soort: 'kap' });
  maak.kegel(p, [y + 1.27, 0.25], [y + 1.3, 0], 20, LICHT);
  maak.kegel(p, [y + 1.64, 0.235], [y + 1.53, 0], 20, { kleur: '#ffcb81', soort: 'kap' });
}

/** Rode gestoffeerde banken met een hoge rug, aan weerszijden van het middenpad. */
function bank(maak: Maaksel, u: number) {
  blok(maak, [u, RUG_V + 0.33], [2.26, 0.31], [y, y + 0.34], { kleur: '#751321' });
  for (const du of [-1.72, -0.575, 0.575, 1.72]) {
    blok(maak, [u + du, RUG_V], [0.566, 0.096], [y + 0.06, y + 1.36], ROOD);
    blok(maak, [u + du, RUG_V + 0.4], [0.566, 0.29], [y + 0.34, y + 0.45], ROOD);
  }
  blad(maak, u, RUG_V + 1.16, 2.14, 0.43);
  for (const kant of [-1, 1]) {
    schemerlamp(maak, u + kant * 1.22, RUG_V + 1.16);
    laptop(maak, u + kant * 0.61, RUG_V + 1.04, -1);
  }
}

export function bouwStudie(maak: Maaksel) {
  for (const u of BANKEN) bank(maak, u);
  for (const { u, v, half } of STUDIE) {
    blad(maak, u, v, ...half);
    for (const kant of [-1, 1]) {
      laptop(maak, u - kant * 1.8, v + kant * 0.31, kant);
      blok(maak, [u + kant * 0.6, v + kant * 0.31], [0.19, 0.125], [y + 0.756, y + 0.79], { kleur: '#546073' });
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
