import * as THREE from 'three';
import { maakBouwsel, type Bouwsel, type Fietspunt, type Stof } from './bouwsel';

/** Hoe precies: 2 is je eigen fiets, 1 een fiets vlakbij, 0 een fiets verderop in het rek. */
export type Fijnheid = 0 | 1 | 2;

const RONDTE = [12, 24, 44] as const;
const SPAKEN = [6, 18, 32] as const;

/** Spaken lopen om en om van de linker- en rechterkant van de naaf naar de velg, een beetje schuin, zoals het hoort. */
function zetSpaken(bouwsel: Bouwsel, [, hoog, vooruit]: Fietspunt, straal: number, fijn: Fijnheid) {
  const aantal = SPAKEN[fijn];
  for (let i = 0; i < aantal; i++) {
    const kant = i % 2 ? 1 : -1;
    const eind = (i / aantal) * Math.PI * 2;
    const begin = eind + (i % 4 < 2 ? 1 : -1) * (fijn ? 0.9 : 0);
    const op = (hoek: number, ver: number, rechts: number): Fietspunt =>
      [rechts, hoog + Math.cos(hoek) * ver, vooruit + Math.sin(hoek) * ver];
    bouwsel.buis(op(begin, fijn ? 0.032 : 0, kant * (fijn ? 0.028 : 0.01)), op(eind, straal, 0), fijn === 2 ? 0.0012 : 0.0018, 'chroom', 3);
  }
}

/** Wiel met band, velg, reflectiestreep, spaken en naaf. */
export function bouwWiel(bouwsel: Bouwsel, as: Fietspunt, straal: number, band: number, fijn: Fijnheid) {
  const rond = RONDTE[fijn];
  bouwsel.ring(as, straal - band, band, 'rubber', rond, fijn === 0 ? 3 : fijn === 1 ? 5 : 10);
  if (fijn > 0) {
    bouwsel.ring(as, straal - band * 2.05, band * 0.5, 'chroom', rond, fijn === 2 ? 8 : 4);
    bouwsel.schijf(as, 0.034, 0.05, 'chroom', fijn === 2 ? 20 : 8);
    bouwsel.schijf(as, 0.012, 0.13, 'chroom', 8);
  }
  if (fijn === 2) {
    for (const kant of [-1, 1]) bouwsel.ring([kant * band * 0.8, as[1], as[2]], straal - band * 1.25, 0.0022, 'wit', rond, 4);
    bouwsel.buis([0, as[1] + straal - band * 2.6, as[2]], [0, as[1] + straal - band * 5, as[2]], 0.004, 'chroom', 6);
  }
  zetSpaken(bouwsel, as, straal - band * 2, fijn);
}

/** Doorsnede van een spatbord: opzij en hoe ver onder de top, van links naar rechts. */
const BOOG = [[-0.029, 0.017], [-0.027, 0.006], [-0.014, 0.001], [0.014, 0.001], [0.027, 0.006], [0.029, 0.017]] as const;

/** Spatbord: een gebogen strook over een deel van het wiel. Hoeken in graden, 0 is bovenop, vooruit positief. */
export function bouwSpatbord(
  bouwsel: Bouwsel, [, hoog, vooruit]: Fietspunt, straal: number, [van, tot]: readonly [number, number], fijn: Fijnheid, stof: Stof = 'lak',
) {
  const stappen = Math.max(2, Math.ceil((Math.abs(tot - van) / 160) * [6, 12, 36][fijn]!));
  const doorsnede = fijn === 0 ? [BOOG[0], BOOG[2], BOOG[3], BOOG[5]] : BOOG;
  const [plekken, index]: [number[], number[]] = [[], []];
  for (let i = 0; i <= stappen; i++) {
    const hoek = ((van + ((tot - van) * i) / stappen) * Math.PI) / 180;
    for (const [rechts, diep] of doorsnede) {
      plekken.push(rechts, hoog + Math.cos(hoek) * (straal - diep), -(vooruit + Math.sin(hoek) * (straal - diep)));
    }
    if (i === stappen) continue;
    for (let j = 0; j < doorsnede.length - 1; j++) {
      const a = i * doorsnede.length + j;
      const c = a + doorsnede.length;
      index.push(a, a + 1, c, a + 1, c + 1, c, a, c, a + 1, a + 1, c, c + 1);
    }
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  // De ene helft is de buitenkant: alleen die telt voor het licht, anders heffen beide kanten elkaar op.
  vorm.setIndex(index.filter((_, i) => i % 12 < 6));
  vorm.computeVertexNormals();
  vorm.setIndex(index);
  bouwsel.vorm(vorm, stof);
}

/** Losse wielvorm rond zijn eigen as, om te laten draaien. */
export function losWiel(straal: number, band: number, fijn: Fijnheid) {
  const bouwsel = maakBouwsel();
  bouwWiel(bouwsel, [0, 0, 0], straal, band, fijn);
  return bouwsel.klaar()!;
}
