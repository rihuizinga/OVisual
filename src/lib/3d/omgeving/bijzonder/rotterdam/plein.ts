import type { Metselaar } from '../markt/vorm/metselaar';
import type { Punt2 } from '../markt/vorm/typen';
import { palen } from './hindernissen';
import { DAK, GLAS, RAND, STIJL } from './kleuren';
import { GLASDAK, HALTEKAP, HALTEKAPPEN } from './maten';
import { dek, lager, plat, schot, strook, tussen } from './vlakken';

/** Het schuine glazen dak op het plein, met liggers onder het glas en glazen wanden. */
export function bouwGlasdak(m: Metselaar, fijn: boolean) {
  const { hoeken: [west, noord, oost, zuid], hoogte } = GLASDAK;
  dek(m, GLASDAK.hoeken, hoogte, GLAS);
  dek(m, GLASDAK.hoeken, lager(hoogte, 0.12), GLAS, 'onder');
  for (const zijde of [[west, zuid], [zuid, oost], [oost, noord], [noord, west]] as const) {
    schot(m, zijde, plat(0), lager(hoogte, 0.25), GLAS);
    schot(m, zijde, lager(hoogte, 0.25), lager(hoogte, -0.05), RAND);
  }
  if (!fijn) return;
  for (let i = 0; i <= 10; i++) strook(m, [tussen(west, zuid, i / 10), tussen(noord, oost, i / 10)], 0.14, lager(hoogte, -0.05), STIJL);
}

/** Vierkante paal op de plek van een punt. */
function paal(m: Metselaar, [x, z]: Punt2, hoog: number) {
  const h = 0.05;
  const om: readonly Punt2[] = [[x - h, z + h], [x + h, z + h], [x + h, z - h], [x - h, z - h]];
  om.forEach((punt, i) => schot(m, [punt, om[(i + 1) % 4]!], plat(0), plat(hoog), STIJL));
}

/** De kappen boven de haltes rechts van de hal. */
export function bouwHaltekappen(m: Metselaar, fijn: boolean) {
  const { half, dak, dik } = HALTEKAP;
  for (const kap of HALTEKAPPEN) {
    const [a, b] = kap;
    const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [x, z] = [((b[1] - a[1]) / lang) * half, (-(b[0] - a[0]) / lang) * half];
    // Van boven gezien tegen de klok in: rechts vooraan, rechts achteraan, links achteraan, links vooraan.
    const om: readonly Punt2[] = [[b[0] + x, b[1] + z], [a[0] + x, a[1] + z], [a[0] - x, a[1] - z], [b[0] - x, b[1] - z]];
    dek(m, om, plat(dak), DAK);
    dek(m, om, plat(dak - dik), RAND, 'onder');
    om.forEach((punt, i) => schot(m, [punt, om[(i + 1) % 4]!], plat(dak - dik), plat(dak), RAND));
    if (fijn) for (const plek of palen(kap)) paal(m, plek, dak - dik);
  }
}
