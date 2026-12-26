import * as THREE from 'three';
import { DEUR, GALMBORD, GOUD, KERKGLAS, LICHTE_STEEN, OUDE_STEEN, SMEEDIJZER, WIJZERPLAAT } from '../kleuren';
import { GLASDIEP } from '../kerk/schip';
import { maaswerk } from '../kerk/venster';
import type { Metselaar } from '../vorm/metselaar';
import type { Gat } from '../vorm/typen';
import { blok, boog, opPlek, rechthoek, schijf, veelhoek, wand, zuil } from '../vorm/vormen';
import { HOEKTOREN, ROMP, SCHEEF, TOP, TROMMEL } from './maten';

/** Alles aan de toren helt met de hoogte steeds verder naar de gracht. */
const HELLING = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, SCHEEF, 1, 0, 0, 0, 0, 1);

/** Eén zijde van de romp: hoge blinde nissen, een klok en daarboven twee galmgaten. Aan de gracht zit de ingang. */
function romp(m: Metselaar, gracht: boolean, fijn: boolean) {
  const nis = (x: number, y: number, breed: number, hoog: number, vulling: Gat['vulling'], diep = 0.7): Gat =>
    ({ omtrek: boog(x, y, breed, hoog, true), diep, vulling, dag: LICHTE_STEEN });
  const gaten = [
    ...(gracht ? [nis(0, 0.2, 2.6, 4.4, DEUR, 0.9), nis(0, 7, 4.2, 12, KERKGLAS, GLASDIEP)] : []),
    ...[-2.4, 2.4].map((x) => nis(x, 22, 1.7, 10, OUDE_STEEN)),
    ...[-1.9, 1.9].map((x) => nis(x, 37.4, 1.8, 8.6, GALMBORD)),
  ];
  wand(m, rechthoek(0, 0, ROMP.half * 2, ROMP.tot), gaten, OUDE_STEEN);
  if (fijn && gracht) maaswerk(m, { y: 7, breed: 4.2, hoog: 12 }, GLASDIEP, 3, true);
  m.in(opPlek(0, 34.4, 0.2), () => schijf(m, 1.6, WIJZERPLAAT));
  for (const y of fijn ? [6, 20.6, 32.4, 36.4, 47.4] : [20.6, 47.4]) {
    blok(m, [-ROMP.half, y, 0], [ROMP.half, y + 0.45, 0.22], LICHTE_STEEN);
  }
}

/** Zware steunberen die naar boven smaller worden; ze dragen de hoektorens. */
function steunberen(m: Metselaar, fijn: boolean) {
  for (const x of [-5.6, 5.6]) for (const [van, tot, uit] of [[0, 16, 1.8], [16, 31, 1.4], [31, 44, 0.9]] as const) {
    blok(m, [x - 0.85, van, 0], [x + 0.85, tot, uit], OUDE_STEEN, LICHTE_STEEN);
    if (fijn) blok(m, [x - 0.93, tot - 0.35, 0], [x + 0.93, tot, uit + 0.08], LICHTE_STEEN);
  }
}

export function bouwTorenzijde(m: Metselaar, graden: number, fijn: boolean) {
  m.in(HELLING, () => m.in(opPlek(0, 0, 0, graden), () => m.in(opPlek(0, 0, ROMP.half), () => {
    romp(m, graden === 0, fijn);
    steunberen(m, fijn);
  })));
}

/** Achthoekig hoektorentje met een stenen spits en smalle galmgaten. */
function hoektoren(m: Metselaar, x: number, z: number, fijn: boolean) {
  const { half, van, romp: tot, top } = HOEKTOREN;
  zuil(m, veelhoek(8, half, x, z), van, tot, OUDE_STEEN, { dek: null });
  zuil(m, veelhoek(8, half + 0.15, x, z), tot - 0.4, tot, LICHTE_STEEN);
  zuil(m, veelhoek(8, half, x, z), tot, top, OUDE_STEEN, { krimp: 0, as: [x, z] });
  if (!fijn) return;
  for (let i = 0; i < 8; i++) m.in(opPlek(x, 0, z, i * 45), () => {
    m.vlak(boog(0, 48.4, 0.7, 2.7, true, 3).map(([px, py]) => [px, py, half + 0.02]), GALMBORD);
  });
  m.in(opPlek(x, top - 0.3, z), () => m.rond([[0.12, 0], [0.22, 0.3], [0.05, 0.7], [0.02, 1.4]], 6, GOUD));
}

/** Omloop, vier hoektorens en in het midden een achtkante stenen spits met windvaan. */
export function bouwKroon(m: Metselaar, fijn: boolean) {
  m.in(HELLING, () => {
    zuil(m, veelhoek(4, ROMP.half + 0.3), ROMP.tot, ROMP.tot + 0.9, LICHTE_STEEN);
    const { plek } = HOEKTOREN;
    for (const x of [-plek, plek]) for (const z of [-plek, plek]) hoektoren(m, x, z, fijn);
    zuil(m, veelhoek(8, TROMMEL.half), ROMP.tot, TROMMEL.tot, OUDE_STEEN, { dek: null });
    zuil(m, veelhoek(8, TROMMEL.half + 0.2), TROMMEL.tot - 0.5, TROMMEL.tot, LICHTE_STEEN);
    zuil(m, veelhoek(8, TROMMEL.half - 0.2), TROMMEL.tot, TOP - 1.4, OUDE_STEEN, { krimp: 0.04 });
    m.in(opPlek(0, TOP - 1.5, 0), () => m.rond([[0.16, 0], [0.36, 0.35], [0.16, 0.75], [0.05, 1], [0.04, 2.6]], 6, GOUD));
    blok(m, [-0.6, TOP + 0.3, -0.04], [0.6, TOP + 0.42, 0.04], SMEEDIJZER);
  });
}
