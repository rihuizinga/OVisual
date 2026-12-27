import type { Metselaar } from '../markt/vorm/metselaar';
import type { Punt2 } from '../markt/vorm/typen';
import { palen } from './hindernissen';
import { BORDJE, DONKER, GRIJS, GROENGLAS, STIJL } from './kleuren';
import { GLASDAK, HALTEKAP, HALTEKAPPEN } from './maten';
import { dek, lager, plat, schot, strook, tussen } from './vlakken';

/** De open, hoge kant van het glazen dak: een grijze omlijsting met een bordje, en binnen een rij paaltjes. */
function bouwIngang(m: Metselaar) {
  const { hoeken: [west, noord, oost, zuid], hoogte } = GLASDAK;
  for (const [a, b] of [[zuid, oost], [oost, zuid]] as const) {
    schot(m, [a, b], lager(hoogte, 0.85), lager(hoogte, -0.1), GRIJS);
    for (const [van, tot] of [[0, 0.06], [0.94, 1]] as const) {
      schot(m, [tussen(a, b, van), tussen(a, b, tot)], plat(0), lager(hoogte, 0.85), GRIJS);
    }
  }
  const [bx, bz] = tussen(zuid, oost, 0.3);
  const begin = [bx + 0.05, bz + 0.09] as const;
  schot(m, [begin, tussen(begin, [oost[0] + 0.05, oost[1] + 0.09], 0.22)], plat(3.35), plat(3.75), BORDJE);
  dek(m, GLASDAK.hoeken, plat(0.02), DONKER);
  for (let i = 1; i <= 6; i++) {
    const plek = tussen(tussen(zuid, oost, 0.5), tussen(west, noord, 0.5), i * 0.1);
    paal(m, plek, 1);
    schot(m, [plek, [plek[0] + 0.3, plek[1] - 0.18]], plat(0.75), plat(1.05), BORDJE);
  }
}

/** Het schuine glazen dak op het plein, hoog aan de kant van de weg en laag aan de kant van het station. */
export function bouwGlasdak(m: Metselaar, fijn: boolean) {
  const { hoeken: [west, noord, oost, zuid], hoogte } = GLASDAK;
  dek(m, GLASDAK.hoeken, hoogte, GROENGLAS);
  dek(m, GLASDAK.hoeken, lager(hoogte, 0.12), GROENGLAS, 'onder');
  for (const [a, b] of [[west, zuid], [oost, noord]] as const) {
    schot(m, [a, b], plat(0), lager(hoogte, 0.2), GROENGLAS);
    schot(m, [b, a], plat(0), lager(hoogte, 0.2), GROENGLAS);
    schot(m, [a, b], lager(hoogte, 0.2), lager(hoogte, -0.05), DONKER);
  }
  schot(m, [noord, west], plat(0), lager(hoogte, -0.05), DONKER);
  if (!fijn) return;
  bouwIngang(m);
  for (let i = 0; i <= 8; i++) {
    const balk = [tussen(west, zuid, i / 8), tussen(noord, oost, i / 8)] as const;
    strook(m, balk, 0.35, lager(hoogte, -0.05), STIJL);
    strook(m, balk, 0.35, lager(hoogte, 0.2), STIJL, 'onder');
  }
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
    dek(m, om, plat(dak), GRIJS);
    dek(m, om, plat(dak - dik), GRIJS, 'onder');
    om.forEach((punt, i) => schot(m, [punt, om[(i + 1) % 4]!], plat(dak - dik), plat(dak), GRIJS));
    if (fijn) for (const plek of palen(kap)) paal(m, plek, dak - dik);
  }
}
