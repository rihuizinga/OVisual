import * as THREE from 'three';
import { klem } from '../../../rekenen/getal';
import { verf, type Verf, type Vorm } from '../../station/basis/vormen';
import type { Punt } from '../../spoor/spoorpad';
import { KAST_M, ONDER_Y, opLijn, type Automaat } from './maten';
import { LAK } from './verf';

/** Hoe fijn een auto getekend wordt: 2 is vlak bij je, 0 is een straat verder. */
export type Fijnheid = 0 | 1 | 2;

const wielplekken = ({ vooras, wielbasis }: Automaat) => [vooras, vooras + wielbasis];

/** De neus en de achterkant lopen van boven gezien rond; `z` is de afstand tot het dichtstbijzijnde eind. */
const RONDING: readonly Punt[] = [[0, 0.76], [0.05, 0.86], [0.14, 0.925], [0.32, 0.97], [0.7, 1]];

/** Halve breedte van de bak op een plek; onderin en vlak onder de ruiten iets smaller. */
export function halfOp({ lang, breed, lijn }: Automaat, z: number, y: number): number {
  const rond = opLijn(RONDING, Math.min(z, lang - z));
  const t = klem((y - ONDER_Y) / (opLijn(lijn, z) - ONDER_Y));
  const bol = t < 0.45 ? 0.95 + 0.05 * Math.sin((t / 0.45) * (Math.PI / 2)) : 1 - 0.055 * ((t - 0.45) / 0.55) ** 2;
  return (breed / 2) * rond * bol;
}

/** Onderrand van de zijkant: boven een wiel loopt hij met een boog omhoog. */
function onderkant(maat: Automaat, z: number): number {
  const straal = maat.wiel + KAST_M;
  const boog = wielplekken(maat).map((as) => (Math.abs(z - as) < straal ? maat.wiel + Math.sqrt(straal ** 2 - (z - as) ** 2) : 0));
  return Math.max(ONDER_Y, ...boog);
}

/** De plekken van neus tot achterkant waar we een doorsnede maken. */
function doorsneden(maat: Automaat, fijn: Fijnheid): number[] {
  const straal = maat.wiel + KAST_M;
  const stappen = [2, 4, 10][fijn]!;
  const bogen = fijn === 0 ? [] : wielplekken(maat).flatMap((as) => [
    as - straal - 0.004, as + straal + 0.004,
    ...Array.from({ length: stappen + 1 }, (_, i) => as - Math.cos((i / stappen) * Math.PI) * straal * 0.999),
  ]);
  const ronding = [0.05, 0.14, 0.32].flatMap((ver) => (fijn === 2 ? [ver, maat.lang - ver] : []));
  const lijn = fijn === 0 ? maat.lijn.filter((_, i) => i !== 1) : maat.lijn;
  const alle = [...lijn.map(([z]) => z), ...bogen, ...ronding].sort((a, b) => a - b);
  return alle.filter((z, i) => i === 0 || z - alle[i - 1]! > 0.003);
}

/** Hoe hoog de punten op een zijkant zitten, van onder (0) naar boven (1), en daarna hoe ver ze naar binnen lopen. */
const HOOGTES: Record<Fijnheid, readonly number[]> = {
  0: [0, 0.5, 1], 1: [0, 0.4, 0.92, 1], 2: [0, 0.14, 0.35, 0.55, 0.74, 0.88, 0.97, 1],
};
const BOVEN: Record<Fijnheid, readonly number[]> = { 0: [], 1: [0.7], 2: [0.93, 0.6] };

/** Eén doorsnede, van linksonder over de motorkap naar rechtsonder. */
function snede(maat: Automaat, z: number, fijn: Fijnheid): Punt[] {
  const [onder, boven] = [fijn === 0 ? ONDER_Y + 0.05 : onderkant(maat, z), opLijn(maat.lijn, z)];
  const kant = HOOGTES[fijn].map((t): Punt => {
    const y = onder + (boven - 0.02 - onder) * t;
    return [halfOp(maat, z, y) - (t === 1 ? 0.02 : 0), y];
  });
  const breed = kant.at(-1)![0];
  const dek = BOVEN[fijn].map((deel): Punt => [breed * deel, boven + 0.03 * (1 - deel ** 2)]);
  const half = [...kant, ...dek];
  return [...half.map(([x, y]): Punt => [-x, y]), [0, boven + 0.03], ...half.toReversed()];
}

/** Maakt van punten en driehoeken een vorm in één verf. */
export function vel(punten: readonly number[], index: number[], stijl: Verf): Vorm {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(punten, 3));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return verf(vorm, stijl);
}

/** Spant een vel tussen doorsneden die elk evenveel punten hebben. */
export function span(rijen: readonly (readonly (readonly [number, number, number])[])[], stijl: Verf): Vorm {
  const breed = rijen[0]!.length;
  const index: number[] = [];
  for (let i = 0; i < rijen.length - 1; i++) {
    for (let j = 0; j < breed - 1; j++) {
      const a = i * breed + j;
      index.push(a, a + breed, a + 1, a + 1, a + breed, a + breed + 1);
    }
  }
  return vel(rijen.flat(2), index, stijl);
}

/** De plaat aan de voor- of achterkant, binnen de laatste doorsnede. */
function sluit(rand: readonly Punt[], z: number, voor: boolean): Vorm {
  const midden = [0, rand.reduce((som, [, y]) => som + y, 0) / rand.length, z];
  const n = rand.length;
  const index = rand.flatMap((_, i) => (voor ? [n, i, (i + 1) % n] : [n, (i + 1) % n, i]));
  return vel([...rand.flatMap(([x, y]) => [x, y, z]), ...midden], index, LAK);
}

/** De gelakte bak van neus tot achterklep, met uitsparingen voor de wielen. */
export function bouwBak(maat: Automaat, fijn: Fijnheid): Vorm[] {
  const sneden = doorsneden(maat, fijn).map((z) => ({ z, rand: snede(maat, z, fijn) }));
  const [voor, achter] = [sneden[0]!, sneden.at(-1)!];
  return [
    span(sneden.map(({ z, rand }) => rand.map(([x, y]) => [x, y, z] as const)), LAK),
    sluit(voor.rand, voor.z, true), sluit(achter.rand, achter.z, false),
  ];
}
