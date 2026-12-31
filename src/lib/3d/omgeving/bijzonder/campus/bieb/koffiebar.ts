import type { Maaksel, Verf } from '../maaksel';
import { KANTINE } from './meubels';
import { HAL_Y, plek, plafond } from './plan';
import { blok, zuil } from './vormen';

const HOUT: Verf = { kleur: '#ac7445', soort: 'planken' };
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

export function bouwKantine(maak: Maaksel) {
  blok(maak, [u, v], half, [h, h + 0.94], HOUT);
  blok(maak, [u, v], [0.51, 2.48], [h + 0.94, h + 1], DONKER);
  blok(maak, [u + 0.484, v], [0.009, 2.4], [h + 0.88, h + 0.908], LICHT);
  vitrine(maak);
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
  for (const z of [v - 1.52, v, v + 1.52]) {
    zuil(maak, [u, z], 0.012, [h + 2.12, plafond(plek(u, z))], DONKER);
    maak.kegel(plek(u, z), [h + 2.1, 0.22], [h + 2.35, 0.045], 16, DONKER);
    maak.kegel(plek(u, z), [h + 2.1, 0.217], [h + 2.08, 0], 16, LICHT);
  }
}
