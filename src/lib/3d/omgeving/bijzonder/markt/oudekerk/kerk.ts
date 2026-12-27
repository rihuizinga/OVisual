import { DONKERE_LEI, LICHTE_STEEN, LOOD, OUDE_STEEN } from '../kleuren';
import { GLASDIEP, kerkraam, langeMuur, topgevel, zadeldak } from '../kerk/schip';
import { maaswerk, type Raammaat } from '../kerk/venster';
import type { Metselaar } from '../vorm/metselaar';
import type { Punt2 } from '../vorm/typen';
import { blok, opPlek, rechthoek, veelhoek, wand, zuil } from '../vorm/vormen';
import { DAKRUITER, NOORDARM, SCHIP, ZUIDARM, type Beuk } from './maten';

/** Hoog schip van de toren tot het koor, met ramen boven de zijbeuken. */
export function bouwSchip(m: Metselaar, fijn: boolean) {
  const { links, rechts, goot, nok, voor, tot } = SCHIP;
  zadeldak(m, [[links, goot], nok, [rechts, goot]], voor, tot);
  const raam = { y: 15.4, breed: 1.9, hoog: 4.8 };
  for (const [x, kant] of [[links, -1], [rechts, 1]] as const) {
    langeMuur(m, { x, kant, van: voor, tot, hoogte: [11, goot], raam, steunbeer: 0, steen: OUDE_STEEN }, fijn);
  }
  // De voorgevel van het schip is te zien naast de toren.
  m.in(opPlek(0, 0, voor), () => wand(m, [[links, 0], [rechts, 0], [rechts, goot], nok, [links, goot]], [], OUDE_STEEN));
}

/** Zijbeuk met een eigen zadeldak, een puntgevel aan de voorkant en ramen in de buitenmuur. */
export function bouwBeuk(m: Metselaar, { kant, binnen, nok, buiten, voor, tot }: Beuk, fijn: boolean) {
  const [a, b] = kant < 0 ? [buiten, binnen] : [binnen, buiten];
  zadeldak(m, [a, nok, b], voor, tot);
  const midden = (a[0] + b[0]) / 2;
  const goot = Math.min(a[1], b[1]);
  m.in(opPlek(midden, 0, voor), () => {
    topgevel(m, b[0] - a[0], goot, { x: nok[0] - midden, y: nok[1] - 0.7 }, { breed: 3.4, y: 3.4, hoog: 9 }, fijn, OUDE_STEEN);
  });
  // Achterwand: waar de volgende beuk smaller is, kijk je daar tegenaan.
  const wandpunten: Punt2[] = [[-b[0], 0], [-a[0], 0], [-a[0], a[1]], [-nok[0], nok[1]], [-b[0], b[1]]];
  m.in(opPlek(0, 0, tot, 180), () => wand(m, wandpunten, [], OUDE_STEEN));
  const raam = { y: 3, breed: 2.4, hoog: buiten[1] - 4.4 };
  langeMuur(m, { x: buiten[0], kant, van: voor, tot, hoogte: [0, buiten[1]], raam, steunbeer: 1, steen: OUDE_STEEN }, fijn);
}

interface Einde {
  as: Punt2;
  straal: number;
  onder: number;
  goot: number;
  nok: number;
  raam: Raammaat;
}

/** Veelhoekig eind van een koor: vijf muren met een raam, en een dak dat naar de nok loopt. */
function einde(m: Metselaar, { as: [x, z], straal, onder, goot, nok, raam }: Einde, fijn: boolean) {
  const punten = Array.from({ length: 6 }, (_, i): Punt2 => {
    const h = (i / 5) * Math.PI;
    return [x + Math.cos(h) * straal, z - Math.sin(h) * straal];
  });
  punten.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = punten[i]!;
    const [mx, mz] = [(ax + bx) / 2, (az + bz) / 2];
    const breed = Math.hypot(bx - ax, bz - az);
    m.in(opPlek(mx, 0, mz, (Math.atan2(mx - x, mz - z) * 180) / Math.PI), () => {
      wand(m, rechthoek(0, onder, breed, goot - onder), [kerkraam(raam)], OUDE_STEEN);
      if (fijn) maaswerk(m, raam, GLASDIEP, 2);
      blok(m, [-breed / 2, goot - 0.4, 0], [breed / 2, goot, 0.3], LICHTE_STEEN);
      blok(m, [-breed / 2 - 0.5, onder, -0.4], [-breed / 2 + 0.5, goot - 1.6, 1.1], OUDE_STEEN, LICHTE_STEEN);
    });
    m.vlak([[bx, goot, bz], [x, nok, z], [ax, goot, az]], DONKERE_LEI);
  });
}

/** Het hoge koor en het lagere koor ernaast. */
export function bouwKoren(m: Metselaar, fijn: boolean) {
  const { links, rechts, goot, nok: [x, nok], tot } = SCHIP;
  einde(m, { as: [x, tot], straal: (rechts - links) / 2, onder: 0, goot, nok, raam: { y: 6, breed: 2.4, hoog: 13 } }, fijn);
  einde(m, { as: [-13, tot], straal: 5.25, onder: 0, goot: 13.5, nok: 21.3, raam: { y: 4, breed: 1.7, hoog: 7.6 } }, fijn);
}

/** Noorderdwarsschip met grote ramen, en aan de zuidkant een topgevel boven de zijbeuk. */
export function bouwDwarsschip(m: Metselaar, fijn: boolean) {
  const { links, rechts, voor, achter, goot, nok } = NOORDARM;
  const [z, half] = [(voor + achter) / 2, (voor - achter) / 2];
  m.vlak([[links, goot, voor], [rechts, goot, voor], [rechts, nok, z], [links, nok, z]], LOOD);
  m.vlak([[rechts, goot, achter], [links, goot, achter], [links, nok, z], [rechts, nok, z]], LOOD);
  const groot = { breed: 6.4, y: 5, hoog: 17 };
  m.in(opPlek(links, 0, z, -90), () => {
    wand(m, [[-half, 0], [half, 0], [half, goot], [0, nok], [-half, goot]], [kerkraam(groot)], OUDE_STEEN);
    if (fijn) maaswerk(m, groot, GLASDIEP, 4, true);
    blok(m, [-half, goot - 0.5, -0.02], [half, goot + 0.9, 0.35], LICHTE_STEEN);
    for (const x of [-half, half]) {
      blok(m, [x - 0.9, 0, -0.9], [x + 0.9, goot - 1, 1.6], OUDE_STEEN, LICHTE_STEEN);
      zuil(m, veelhoek(4, 0.5, x, 0.2), goot - 1, goot + 3.4, LICHTE_STEEN, { krimp: 0, as: [x, 0.2] });
    }
  });
  const breed = rechts - links;
  const hoog = { y: 14, breed: 3, hoog: 10 };
  for (const [vlak, graden] of [[voor, 0], [achter, 180]] as const) m.in(opPlek((links + rechts) / 2, 0, vlak, graden), () => {
    const plekken = [-26.5, -18.5, -11.6].map((x) => ({ ...hoog, x: (x - (links + rechts) / 2) * Math.cos((graden * Math.PI) / 180) }));
    wand(m, rechthoek(0, 0, breed, goot), plekken.map((raam) => kerkraam(raam, fijn ? 5 : 2)), OUDE_STEEN);
    if (fijn) for (const raam of plekken) maaswerk(m, raam, GLASDIEP, 3);
    blok(m, [-breed / 2, goot - 0.5, -0.02], [breed / 2, goot + 0.4, 0.35], LICHTE_STEEN);
  });
}

export function bouwZuidarm(m: Metselaar, fijn: boolean) {
  const { x, z, half, goot, nok } = ZUIDARM;
  m.in(opPlek(x, 0, z, 90), () => {
    topgevel(m, half * 2, goot, { x: 0, y: nok - 0.7 }, { breed: 4.4, y: 14, hoog: 11 }, fijn, OUDE_STEEN);
    // Dak van de korte arm, tot in het dak van het schip.
    zadeldak(m, [[-half, goot], [0, nok], [half, goot]], 0, -8.4);
  });
  // Smalle zijmuren tussen het schip en de topgevel.
  const diep = x - SCHIP.rechts;
  for (const [vlak, graden] of [[z + half, 0], [z - half, 180]] as const) {
    m.in(opPlek(x - diep / 2, 0, vlak, graden), () => wand(m, rechthoek(0, 11, diep, goot - 11), [], OUDE_STEEN));
  }
  const { x: dx, z: dz, tot } = DAKRUITER;
  zuil(m, veelhoek(8, 0.9, dx, dz), 30.5, 34.2, LOOD);
  zuil(m, veelhoek(8, 1.1, dx, dz), 34.2, tot, LOOD, { krimp: 0, as: [dx, dz] });
}

/** Lage kapellen en de consistorie tegen de kerk; de hoogten zijn gemeten, de vorm is vereenvoudigd. */
export function bouwKapellen(m: Metselaar) {
  const kapel = (grond: readonly Punt2[], goot: number, nok: number, as: Punt2) => {
    zuil(m, grond, 0, goot, OUDE_STEEN, { dek: null });
    zuil(m, grond, goot, nok, DONKERE_LEI, { krimp: 0, as });
  };
  const vak = (x0: number, z0: number, x1: number, z1: number): Punt2[] => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
  kapel(vak(-25.9, -59, -18, -48.9), 13.5, 18.6, [-22, -54]);
  kapel(vak(-25.8, -32.2, -21, -25.6), 8.5, 11.2, [-22, -29]);
  kapel([[16.6, 3.6], [21.2, 3.6], [23.6, 2.8], [25.7, 0.4], [25.5, -1.8], [22.6, -3.6], [16.6, -3.6]], 6.2, 9.8, [20, 0]);
  kapel(vak(6.5, -64.5, 12.4, -60), 8, 11.2, [8.5, -61]);
}
