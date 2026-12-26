import {
  BAKSTEEN, DEUR, DONKERE_LEI, GALMBORD, GOUD, HOEKBLOK, KERKGLAS, LICHTE_STEEN, SMEEDIJZER, WIJZERPLAAT, ZANDSTEEN, ZWARTE_STEEN,
} from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import type { Gat, Verf } from '../vorm/typen';
import { omlijsting } from '../vorm/sieraad';
import { blok, boog, opPlek, plaat, rechthoek, schijf, veelhoek, wand, zuil } from '../vorm/vormen';
import { DONKER, LICHT, SPITS, STEUNBEER, TOP, VIERKANT } from './maten';
import { maaswerk } from './venster';

/** Bakstenen vierkant met een hoge nis, twee slanke spitsbogen en lichte banden. Alleen aan het plein zit het portaal. */
export function bouwTorenzijde(m: Metselaar, graden: number, fijn: boolean) {
  const { half, tot } = VIERKANT;
  m.in(opPlek(0, 0, 0, graden), () => {
    const plein = graden === 0;
    const maat = { y: 6.6, breed: 5.4, hoog: 14.4 };
    const nis: Gat = { omtrek: boog(0, maat.y, maat.breed, maat.hoog, true, 7), diep: 1.1, vulling: KERKGLAS, dag: LICHTE_STEEN };
    const hoog: Gat[] = [-2.5, 2.5].map((x) => ({ omtrek: boog(x, 23.4, 1.9, 13, true), diep: 0.8, vulling: BAKSTEEN, dag: LICHTE_STEEN }));
    m.in(opPlek(0, 0, half), () => {
      wand(m, rechthoek(0, 0, half * 2, tot), [nis, ...hoog], BAKSTEEN);
      const banden = fijn ? [3.4, 5.4, 9.6, 13.8, 18, 21.8, 26.4, 31, 35.6, 39.4] : [21.8, 39.4];
      for (const y of banden) band(m, half, y, y === 21.8 || y === 39.4);
      if (fijn) for (const x of [-2.5, 2.5]) blok(m, [x - 0.12, 23.4, -0.8], [x + 0.12, 35.2, -0.4], LICHTE_STEEN);
      if (fijn) maaswerk(m, maat, 1.1, 3, true);
      if (plein) portaal(m, fijn);
    });
    steunberen(m, fijn);
  });
}

/** Omloop met balustrade boven op het vierkant. */
export function bouwVierkant(m: Metselaar, fijn: boolean) {
  omloop(m, 4, VIERKANT.half + 0.35, VIERKANT.tot, LICHTE_STEEN, fijn);
}

/** Lichte band steen; alleen naast de nissen, want erin loopt hij niet door. */
function band(m: Metselaar, half: number, y: number, doorlopend: boolean) {
  const nis = y < 21 ? 2.95 : 3.6;
  if (doorlopend) return blok(m, [-half, y, 0], [half, y + 0.5, 0.28], LICHTE_STEEN);
  for (const kant of [-1, 1]) {
    blok(m, [Math.min(kant * nis, kant * half), y, 0], [Math.max(kant * nis, kant * half), y + 0.3, 0.05], LICHTE_STEEN);
  }
}

/** Twee steunberen per zijde, in drie stappen smaller, met een lichte dekplaat. */
function steunberen(m: Metselaar, fijn: boolean) {
  const { plek, breed, uit } = STEUNBEER;
  const { half } = VIERKANT;
  for (const x of [-plek, plek]) {
    const stappen = [[0, 14, 1], [14, 30, 0.86], [30, 41, 0.55]] as const;
    for (const [van, tot, deel] of stappen) {
      blok(m, [x - breed / 2, van, half - 0.1], [x + breed / 2, tot, half + uit * deel], BAKSTEEN, LICHTE_STEEN);
      blok(m, [x - breed / 2 - 0.08, tot - 0.35, half], [x + breed / 2 + 0.08, tot, half + uit * deel + 0.08], LICHTE_STEEN);
      if (!fijn) continue;
      for (let y = van + 1.2, i = 0; y < tot - 1; y += 1.9, i++) {
        // Om en om een lang en een kort blok op de hoeken.
        const lang = i % 2 ? 0.24 : 0.42;
        for (const kant of [-1, 1]) {
          const [rand, uiteind] = [x + kant * (breed / 2 + 0.02), x + kant * (breed / 2 - lang)];
          blok(m, [Math.min(rand, uiteind), y, half], [Math.max(rand, uiteind), y + 0.3, half + uit * deel + 0.02], HOEKBLOK);
        }
      }
    }
  }
}

function portaal(m: Metselaar, fijn: boolean) {
  const deur: Gat = { omtrek: boog(0, 0.2, 2.6, 4.4, true), diep: 0.9, vulling: DEUR, dag: LICHTE_STEEN };
  m.in(opPlek(0, 0, 1.6), () => {
    wand(m, rechthoek(0, 0, 8.6, 5.9), [deur], BAKSTEEN);
    if (!fijn) return;
    plaat(m, omlijsting(deur.omtrek, 0.34), 0, 0.12, LICHTE_STEEN);
    blok(m, [-0.05, 0.2, -0.9], [0.05, 4.2, -0.84], SMEEDIJZER);
    for (const y of [0.9, 2.3]) for (const kant of [-1, 1]) {
      blok(m, [Math.min(kant * 0.15, kant * 1.2), y, -0.9], [Math.max(kant * 0.15, kant * 1.2), y + 0.09, -0.85], SMEEDIJZER);
    }
  });
  for (const kant of [-1, 1]) m.in(opPlek(kant * 4.3, 0, 0.8, kant * 90), () => wand(m, rechthoek(0, 0, 1.6, 5.9), [], BAKSTEEN));
  blok(m, [-4.4, 5.6, 0], [4.4, 6, 1.75], LICHTE_STEEN);
  if (fijn) for (const x of [-4.2, -1.75, 1.75, 4.2]) blok(m, [x - 0.2, 0, 1.6], [x + 0.2, 5.6, 1.72], LICHTE_STEEN);
}

/** Balustrade rond een omloop, met spijlen van dichtbij. */
function omloop(m: Metselaar, zijden: number, half: number, y: number, verf: Verf, fijn: boolean) {
  zuil(m, veelhoek(zijden, half), y - 0.4, y, verf);
  if (!fijn) return;
  const breed = half * Math.tan(Math.PI / zijden);
  for (let i = 0; i < zijden; i++) m.in(opPlek(0, y, 0, (i * 360) / zijden), () => {
    const z = half - 0.2;
    blok(m, [-breed, 0.95, z - 0.12], [breed, 1.15, z + 0.12], verf);
    const aantal = Math.round((breed * 2) / 0.7);
    for (let k = 0; k <= aantal; k++) {
      const x = -breed + (k * breed * 2) / aantal;
      blok(m, [x - 0.09, 0, z - 0.08], [x + 0.09, 0.95, z + 0.08], verf);
    }
  });
}

/** Spits torentje met kruisbloem. */
function pinakel(m: Metselaar, [x, z]: readonly [number, number], half: number, van: number, romp: number, top: number, verf: Verf) {
  zuil(m, veelhoek(4, half, x, z), van, romp, verf);
  zuil(m, veelhoek(4, half * 1.2, x, z), romp, top, verf, { krimp: 0, as: [x, z] });
}

/** Lichte achtkant met een hoog raam per zijde, en vier zware pinakels op de hoeken van het vierkant. */
export function bouwLichteAchtkant(m: Metselaar, fijn: boolean) {
  const { half, tot } = LICHT;
  const breed = half * Math.tan(Math.PI / 8) * 2;
  for (let i = 0; i < 8; i++) m.in(opPlek(0, 0, 0, i * 45), () => m.in(opPlek(0, 0, half), () => {
    const raam: Gat = { omtrek: boog(0, 46.5, 2.1, 13.4, true), diep: 0.7, vulling: KERKGLAS };
    wand(m, rechthoek(0, VIERKANT.tot, breed, tot - VIERKANT.tot), [raam], ZANDSTEEN);
    for (const y of fijn ? [45.6, 53, 61.2] : [61.2]) blok(m, [-breed / 2 - 0.1, y, 0], [breed / 2 + 0.1, y + 0.4, 0.2], LICHTE_STEEN);
    if (fijn) maaswerk(m, { y: 46.5, breed: 2.1, hoog: 13.4 }, 0.7, 2);
    if (fijn) blok(m, [-breed / 2 - 0.3, VIERKANT.tot, -0.2], [-breed / 2 + 0.3, tot, 0.4], ZANDSTEEN);
  }));
  const hoek = VIERKANT.half - 1;
  for (const x of [-hoek, hoek]) for (const z of [-hoek, hoek]) {
    pinakel(m, [x, z], 1.15, VIERKANT.tot, 51, 57, ZANDSTEEN);
    if (!fijn) continue;
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      pinakel(m, [x + dx, z + dz], 0.24, 48.5, 51.5, 53.6, ZANDSTEEN);
    }
  }
  omloop(m, 8, half + 0.3, tot, ZWARTE_STEEN, fijn);
}

/** Bijna zwarte achtkant met galmgaten en vier klokken. */
export function bouwDonkereAchtkant(m: Metselaar, fijn: boolean) {
  const { half, tot } = DONKER;
  const breed = half * Math.tan(Math.PI / 8) * 2;
  for (let i = 0; i < 8; i++) m.in(opPlek(0, 0, 0, i * 45), () => m.in(opPlek(0, 0, half), () => {
    const klok = i % 2 === 0;
    const gat: Gat = { omtrek: boog(0, 65.2, 2, klok ? 7.2 : 9.6, true), diep: 0.8, vulling: GALMBORD };
    wand(m, rechthoek(0, LICHT.tot, breed, tot - LICHT.tot), [gat], ZWARTE_STEEN);
    if (klok) m.in(opPlek(0, 74.1, 0.22), () => schijf(m, 1.5, WIJZERPLAAT));
    if (fijn) blok(m, [-0.1, 65.2, -0.75], [0.1, klok ? 71.6 : 74, -0.2], ZWARTE_STEEN);
    const hoek = breed / 2;
    blok(m, [-hoek - 0.28, LICHT.tot, -0.3], [-hoek + 0.28, tot, 0.35], ZWARTE_STEEN);
    zuil(m, veelhoek(4, 0.4, -hoek, 0.05), tot, tot + 3.6, ZWARTE_STEEN, { krimp: 0, as: [-hoek, 0.05] });
  }));
  omloop(m, 8, half + 0.25, tot, ZWARTE_STEEN, fijn);
}

/** Slanke leien spits met een krans van kleine pinakels, een bol en een kruis. */
export function bouwSpits(m: Metselaar, fijn: boolean) {
  SPITS.slice(1).forEach(([half, tot], i) => {
    const [onder, van] = SPITS[i]!;
    zuil(m, veelhoek(8, onder), van, tot, DONKERE_LEI, { krimp: half / onder, dek: null });
  });
  if (fijn) for (let i = 0; i < 8; i++) m.in(opPlek(0, 0, 0, i * 45 + 22.5), () => {
    pinakel(m, [0, 3], 0.3, 79, 82.6, 85.4, ZWARTE_STEEN);
  });
  const einde = SPITS.at(-1)![1];
  m.in(opPlek(0, einde - 0.2, 0), () => m.rond([[0.2, 0], [0.42, 0.35], [0.2, 0.75], [0.06, 1], [0.05, TOP - einde + 0.2]], 6, GOUD));
  blok(m, [-0.62, TOP - 1.2, -0.05], [0.62, TOP - 1.05, 0.05], SMEEDIJZER);
}
