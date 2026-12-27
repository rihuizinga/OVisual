import { BAKSTEEN, DONKERE_LEI, KERKSTEEN as LICHTE_STEEN } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import type { Plek3, Punt2 } from '../vorm/typen';
import { blok, opPlek, rechthoek, veelhoek, wand, zuil } from '../vorm/vormen';
import { DWARS, KOOR } from './maten';
import { GLASDIEP, kerkraam, langeMuur, zadeldak } from './schip';
import { maaswerk, type Raammaat } from './venster';

/** Hoekpunten van het veelhoekige eind, van rechts via achter naar links. */
const eind = (straal: number, stappen: number): Punt2[] => Array.from({ length: stappen + 1 }, (_, i) => {
  const h = (i / stappen) * Math.PI;
  return [KOOR.x + Math.cos(h) * straal, KOOR.rond - Math.sin(h) * straal];
});

/** Muren van het veelhoekige eind, met een spitsboograam in elk vak. */
function rondeMuur(m: Metselaar, straal: number, [onder, boven]: Punt2, raam: Raammaat, steunbeer: number, fijn: boolean) {
  const punten = eind(straal, 7);
  punten.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = punten[i]!;
    const graden = (Math.atan2((ax + bx) / 2 - KOOR.x, (az + bz) / 2 - KOOR.rond) * 180) / Math.PI;
    const breed = Math.hypot(bx - ax, bz - az);
    m.in(opPlek((ax + bx) / 2, 0, (az + bz) / 2, graden), () => {
      wand(m, rechthoek(0, onder, breed, boven - onder), [kerkraam(raam)], BAKSTEEN);
      if (fijn) maaswerk(m, raam, GLASDIEP, 2);
      blok(m, [-breed / 2, boven - 0.4, 0], [breed / 2, boven, 0.3], LICHTE_STEEN);
      if (steunbeer) blok(m, [-breed / 2 - 0.5, onder, -0.4], [-breed / 2 + 0.5, boven - 1.6, steunbeer], BAKSTEEN, LICHTE_STEEN);
    });
  });
}

const BEGIN = DWARS.z - DWARS.half + 0.6;

/** Daken van het hoge koor en de lage omgang eromheen. */
export function bouwKoor(m: Metselaar) {
  const { x, half, goot, nok, omgang, laag, hoog, rond } = KOOR;
  zadeldak(m, [[x - half, goot], [x, nok], [x + half, goot]], BEGIN, rond);
  // Het koor is hoger dan het dwarsschip: daar steekt zijn voorgevel bovenuit.
  const gevel: Punt2[] = [[x - half, 15], [x + half, 15], [x + half, goot], [x, nok], [x - half, goot]];
  m.in(opPlek(0, 0, BEGIN), () => wand(m, gevel, [], BAKSTEEN));
  const binnen = eind(half, 7);
  const buiten = eind(omgang, 7);
  for (let i = 0; i < 7; i++) {
    const [a, b, c, d] = [binnen[i]!, binnen[i + 1]!, buiten[i + 1]!, buiten[i]!];
    m.vlak([[b[0], goot, b[1]], [x, nok, rond], [a[0], goot, a[1]]], DONKERE_LEI);
    m.vlak([[c[0], laag, c[1]], [b[0], hoog, b[1]], [a[0], hoog, a[1]], [d[0], laag, d[1]]], DONKERE_LEI);
  }
}

/** Lange kant van het koor, met het dak en de ramen van de omgang. */
export function bouwKoorzijde(m: Metselaar, kant: number, fijn: boolean) {
  const { x, half, goot, omgang, laag, hoog, rond } = KOOR;
  const [uit, binnenkant] = [x + kant * omgang, x + kant * half];
  const dak: Plek3[] = [[uit, laag, BEGIN], [uit, laag, rond], [binnenkant, hoog, rond], [binnenkant, hoog, BEGIN]];
  m.vlak(kant > 0 ? dak : dak.reverse(), DONKERE_LEI);
  const muur = { kant, van: BEGIN, tot: rond };
  langeMuur(m, { ...muur, x: binnenkant, hoogte: [hoog - 0.5, goot], raam: { y: 19.9, breed: 2.1, hoog: 5 }, steunbeer: 0 }, fijn);
  langeMuur(m, { ...muur, x: uit, hoogte: [0, laag], raam: { y: 3.4, breed: 2.6, hoog: 8 }, steunbeer: 1.2 }, fijn);
}

/** Veelhoekig eind van koor en omgang. */
export function bouwKooreind(m: Metselaar, fijn: boolean) {
  const { half, goot, omgang, laag, hoog } = KOOR;
  rondeMuur(m, half, [hoog - 0.5, goot], { y: 19.9, breed: 1.7, hoog: 5 }, 0, fijn);
  rondeMuur(m, omgang, [0, laag], { y: 3.4, breed: 2.8, hoog: 8 }, 1.2, fijn);
}

/** Klein achthoekig gebouwtje rechts van de toren, waar je binnenkomt, en de lage aanbouw achter het koor. */
export function bouwAanbouw(m: Metselaar) {
  const rand = veelhoek(8, 2.1, 8.9, 9);
  zuil(m, rand, 0, 5.6, BAKSTEEN, { dek: null });
  // Onderkant van het overstek; daar sta je onder.
  m.vlak(veelhoek(8, 2.35, 8.9, 9).map(([x, z]): Plek3 => [x, 5.6, z]).reverse(), DONKERE_LEI);
  zuil(m, veelhoek(8, 2.35, 8.9, 9), 5.6, 9, DONKERE_LEI, { krimp: 0, as: [8.9, 9] });
  zuil(m, [[1, -94], [10, -92.5], [9.6, -99], [1.6, -101]], 0, 11, BAKSTEEN, { dek: null });
  zuil(m, [[1, -94], [10, -92.5], [9.6, -99], [1.6, -101]], 11, 14.6, DONKERE_LEI, { krimp: 0, as: [5.5, -96.5] });
}
