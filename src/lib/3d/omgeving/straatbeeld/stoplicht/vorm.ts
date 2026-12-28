import * as THREE from 'three';
import { buis, doos, schijf, verf, voegSamen, type Verf, type Vorm } from '../../../station/basis/vormen';
import { WIT, ZWART } from '../../../station/onderdelen/verven';
import type { Lichtsoort } from '../typen';
import type { Lichtkleur } from './fase';

const KAST: Verf = { kleur: '#1c1f21', ruw: 0.5 };
const GLAS_UIT: Verf = { kleur: '#0b0c0d', ruw: 0.25 };
const BAND_M = 0.26;
/** De paal gaat een stuk de grond in, want een plein kan bol liggen. */
const INGRAVEN_M = 0.5;
/** Zo ver zit het glas voor het hart van de paal. */
export const GLAS_M = 0.2;

interface Maat { paal: number; straal: number; lampen: Partial<Record<Lichtkleur, number>> }
/** Hoogte van de paal, straal van het glas en de hoogte van elke lamp. */
export const LICHTMATEN: Record<Lichtsoort, Maat> = {
  auto: { paal: 3.3, straal: 0.1, lampen: { rood: 2.97, geel: 2.67, groen: 2.37 } },
  voet: { paal: 2.7, straal: 0.085, lampen: { rood: 2.47, groen: 2.21 } },
};

/** Zwart achterschild met ronde boven- en onderkant en een witte rand; zo ziet de bestuurder het licht ook tegen de zon in. */
function schild(breed: number, van: number, tot: number, z: number, stijl: Verf): Vorm {
  const half = breed / 2;
  const omtrek = new THREE.Shape().moveTo(half, van + half).lineTo(half, tot - half).absarc(0, tot - half, half, 0, Math.PI, false)
    .lineTo(-half, van + half).absarc(0, van + half, half, Math.PI, Math.PI * 2, false);
  return verf(new THREE.ExtrudeGeometry(omtrek, { depth: 0.015, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, z), stijl);
}

/** Halve koker boven een lamp, tegen de zon. */
const klep = (straal: number, y: number) =>
  verf(new THREE.CylinderGeometry(straal * 1.18, straal * 1.18, 0.16, 10, 1, true, -Math.PI / 2, Math.PI)
    .rotateX(-Math.PI / 2).translate(0, y, GLAS_M + 0.07), KAST);

function paal(hoog: number): Vorm[] {
  const banden = Math.floor(2 / BAND_M);
  const delen = Array.from({ length: banden }, (_, i) => buis(0.055, BAND_M, [0, i * BAND_M, 0], i % 2 ? WIT : ZWART, 8));
  const op = banden * BAND_M;
  return [buis(0.055, INGRAVEN_M, [0, -INGRAVEN_M, 0], ZWART, 8), ...delen, buis(0.055, hoog - op, [0, op, 0], ZWART, 8)];
}

/** Een stoplicht met de voorkant naar +z en alle lampen uit. */
export function stoplichtvorm(soort: Lichtsoort): Vorm {
  const { paal: hoog, straal, lampen } = LICHTMATEN[soort];
  const hoogtes = Object.values(lampen);
  const [onder, boven] = [Math.min(...hoogtes) - straal * 1.5, Math.max(...hoogtes) + straal * 1.5];
  const achter = soort === 'voet' ? []
    : [schild(0.56, onder - 0.16, boven + 0.16, 0.08, WIT), schild(0.5, onder - 0.13, boven + 0.13, 0.09, KAST)];
  return voegSamen([
    ...paal(hoog), ...achter, doos([straal * 2.7, boven - onder, 0.14], [0, onder, 0.115], KAST),
    ...hoogtes.flatMap((y) => [schijf(straal, [0, y, GLAS_M - 0.012], GLAS_UIT, 14), klep(straal, y)]),
  ]);
}
