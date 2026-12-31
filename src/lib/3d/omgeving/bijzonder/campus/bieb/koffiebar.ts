import type { Maaksel, Verf } from '../maaksel';
import { KANTINE } from './meubels';
import { HAL_Y, plek, plafond } from './plan';
import { blok, zuil } from './vormen';

const HOUT: Verf = { kleur: '#ce985c', soort: 'eiken' };
const DONKER: Verf = { kleur: '#263539' };
const CHROOM: Verf = { kleur: '#b3bdc1', soort: 'staal' };
const LICHT: Verf = { kleur: '#ffedca', soort: 'lichtband' };
const { u, v, half } = KANTINE;
const h = HAL_Y;

/** Verlichte vitrine met twee planken, belegde broodjes en geglazuurd gebak. */
function vitrine(maak: Maaksel) {
  for (const kant of [-1, 1]) {
    for (const z of [v - 2.26, v - 0.62]) zuil(maak, [u + kant * 0.31, z], 0.018, [h + 1, h + 1.65], CHROOM);
  }
  for (const laag of [0, 1]) {
    const y = h + 1.02 + laag * 0.31;
    blok(maak, [u, v - 1.44], [0.33, 0.84], [y - 0.02, y], CHROOM);
    blok(maak, [u + 0.3, v - 1.44], [0.015, 0.82], [y + 0.25, y + 0.274], LICHT);
    for (let i = 0; i < 6; i++) {
      const p = plek(u + 0.12, v - 2.1 + i * 0.26);
      maak.kegel(p, [y, 0.085], [y + 0.07, 0.105], 9, { kleur: '#c98840' });
      maak.kegel(p, [y + 0.07, 0.106], [y + 0.09, 0.11], 9, { kleur: laag ? '#e5a099' : '#849641' });
      maak.kegel(p, [y + 0.09, 0.11], [y + 0.14, 0], 9, { kleur: laag ? '#ffcab4' : '#f1bb73' });
    }
  }
  blok(maak, [u, v - 1.44], [0.35, 0.86], [h + 1.62, h + 1.66], DONKER);
}

/** Gele wandtegels met verspringende voegen en een lichtlijst onder de bovenkast. */
function achterwand(maak: Maaksel) {
  const x = u - 1.6;
  const voeg = { kleur: '#e9d39b' };
  const geel = { kleur: '#edad13', gloed: 0.35 };
  blok(maak, [x, v], [0.24, half[1]], [h, h + 0.92], DONKER);
  blok(maak, [x, v], [0.26, half[1]], [h + 0.92, h + 0.98], CHROOM);
  blok(maak, [x - 0.2, v], [0.04, half[1]], [h + 0.98, h + 2.38], voeg);
  for (let rij = 0; rij < 10; rij++) {
    const y = h + 0.98 + rij * 0.14;
    for (let i = 0; i <= 16; i++) {
      const z = (i - 8 - (rij % 2) / 2) * half[1] / 8;
      if (z >= half[1]) continue;
      const a = plek(x - 0.155, v + Math.max(z, -half[1]));
      const b = plek(x - 0.155, v + Math.min(z + 0.3, half[1]));
      maak.muur(b, a, [y, y + 0.134], geel);
    }
  }
  blok(maak, [x, v], [0.24, half[1]], [h + 2.38, h + 2.85], HOUT);
  blok(maak, [x + 0.17, v], [0.026, 2.38], [h + 2.35, h + 2.38], LICHT);
  blok(maak, [x - 0.11, v], [0.04, 0.66], [h + 1.52, h + 2.32], DONKER);
  for (const z of [v - 0.32, v + 0.32]) {
    for (let i = 0; i < 6; i++) {
      const y = h + 2.21 - i * 0.11;
      blok(maak, [x - 0.065, z], [0.006, i ? 0.22 : 0.14], [y, y + 0.016], i ? voeg : geel);
    }
  }
  zuil(maak, [x, v + 2.32], 0.1, [h + 0.98, plafond(plek(x, v + 2.32))], geel);
}

function bekers(maak: Maaksel) {
  for (let i = 0; i < 6; i++) {
    const p = plek(u, v - 1.82 + i * 0.151);
    const y = h + 1.92 + (i % 3) * 0.054;
    maak.kegel(p, [h + 1.66, 0.069], [y, 0.051], 10, { kleur: i % 2 ? '#be684b' : '#ebc8a4' });
    maak.kegel(p, [y, 0.051], [y + 0.002, 0], 10, { kleur: '#fff2db' });
    for (let j = 0; j < 5; j++) {
      const laag = h + 1.67 + j * 0.035;
      maak.kegel(p, [laag, 0.072], [laag + 0.009, 0.071], 10, { kleur: '#ffead4' });
    }
  }
}

export function bouwKantine(maak: Maaksel) {
  blok(maak, [u, v], half, [h, h + 0.94], HOUT);
  blok(maak, [u, v], [0.51, 2.48], [h + 0.94, h + 1], DONKER);
  blok(maak, [u + 0.484, v], [0.009, 2.4], [h + 0.88, h + 0.908], LICHT);
  blok(maak, [u + 0.51, v], [0.004, 2.48], [h + 0.94, h + 0.993], CHROOM);
  achterwand(maak);
  vitrine(maak);
  bekers(maak);
  // Pinapparaat, espressomachine, lekbak en kopjes.
  blok(maak, [u + 0.27, v], [0.12, 0.09], [h + 1, h + 1.12], DONKER);
  blok(maak, [u + 0.27, v], [0.08, 0.064], [h + 1.12, h + 1.13], { kleur: '#8bbfbb' });
  blok(maak, [u - 0.19, v + 1.38], [0.14, 0.55], [h + 1, h + 1.52], DONKER);
  blok(maak, [u, v + 1.38], [0.33, 0.57], [h + 1.37, h + 1.56], CHROOM);
  blok(maak, [u, v + 1.38], [0.33, 0.57], [h + 1, h + 1.045], CHROOM);
  for (const z of [v + 1.1, v + 1.64]) {
    zuil(maak, [u + 0.15, z], 0.05, [h + 1.29, h + 1.37], DONKER);
    zuil(maak, [u + 0.15, z], 0.066, [h + 1.045, h + 1.17], { kleur: '#e8ede8' });
  }
  for (const z of [v - 1.86, v - 0.62, v + 0.62, v + 1.86]) {
    zuil(maak, [u, z], 0.012, [h + 2.48, plafond(plek(u, z))], DONKER);
    zuil(maak, [u, z], 0.069, [h + 2.42, h + 2.58], CHROOM);
    maak.kegel(plek(u, z), [h + 2.29, 0.22], [h + 2.45, 0.065], 16, CHROOM);
    maak.kegel(plek(u, z), [h + 2.29, 0.217], [h + 2.28, 0], 16, LICHT);
  }
}
