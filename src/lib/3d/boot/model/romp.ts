import * as THREE from 'three';
import { klem } from '@/lib/rekenen/getal';
import { mantel } from '../../bus/model/plaat';
import type { Punt } from '../../spoor/spoorpad';
import { doos, verf, type Verf, type Vorm } from '../../station/basis/vormen';
import { ACHTER, BINNEN, boegrand, HALF, hekrand, HOOG, KUIP, omtrek } from './maten';
import { BLAUW, RUBBER, WIT } from './verven';

/** Onder water loopt de romp smaller toe, en de boeg wijkt terug. */
const ONDER = [
  { y: -0.65, smal: 0.86, terug: 0.7 }, { y: 0, smal: 0.95, terug: 0.86 },
  { y: 0.15, smal: 0.99, terug: 0.96 }, { y: HOOG.boord, smal: 1, terug: 1 },
] as const;
const RONDING = -3.6;
/** De witte boeg loopt vanaf hier op tot zijn volle hoogte. */
const OPLOOP = { van: -3.2, tot: -4.2 } as const;
const UITSTAP = 0.03;

/** Hoogte van de boegrand boven het water. */
export const boeghoogte = (z: number) =>
  HOOG.boord + (HOOG.boeg - HOOG.boord) * klem((OPLOOP.van - z) / (OPLOOP.van - OPLOOP.tot), 0, 1);

/** Een punt van het boord, een stukje naar buiten. */
export function naarBuiten([x, z]: Punt, meter: number): Punt {
  const [dx, dz] = [x / HALF, Math.min(0, z - RONDING) / 2.3 + Math.max(0, z - 5.35) / 0.55];
  const lang = Math.hypot(dx, dz) || 1;
  return [x + (dx / lang) * meter, z + (dz / lang) * meter];
}

const lijn = (punten: readonly Punt[], y: (z: number) => number, uit: number) =>
  new THREE.CatmullRomCurve3(punten.map((punt) => {
    const [x, z] = naarBuiten(punt, uit);
    return new THREE.Vector3(x, y(punt[1]), z);
  }));
const rand = (punten: readonly Punt[], y: (z: number) => number, uit: number, dik: number, stijl: Verf) =>
  verf(new THREE.TubeGeometry(lijn(punten, y, uit), 40, dik, 7), stijl);

/** De witte boeg boven het gangboord: een band die naar voren oploopt. */
function boegband(): Vorm {
  const punten = boegrand(OPLOOP.van);
  const vorm = new THREE.BufferGeometry();
  const plekken = punten.flatMap((punt) => {
    const [x, z] = naarBuiten(punt, UITSTAP);
    return [punt[0], HOOG.boord - 0.08, punt[1], x, boeghoogte(punt[1]), z];
  });
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.setIndex(punten.slice(1).flatMap((_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]));
  vorm.computeVertexNormals();
  return verf(vorm, WIT);
}

/** Een dek op hoogte `y` binnen een omtrek, met een open kuip erin als die is gegeven. */
function dek(punten: readonly Punt[], y: number, gat?: readonly Punt[]): Vorm {
  const plat = (lijst: readonly Punt[]) => lijst.map(([x, z]) => new THREE.Vector2(x, -z));
  const vlak = new THREE.Shape(plat(punten));
  if (gat) vlak.holes.push(new THREE.Path(plat(gat)));
  return verf(new THREE.ShapeGeometry(vlak).rotateX(-Math.PI / 2).translate(0, y, 0), WIT);
}

const B = BINNEN + 0.03;
/** Het gat in het dek. */
const KUIPRAND: readonly Punt[] = [[-B, KUIP.van], [B, KUIP.van], [B, KUIP.tot], [-B, KUIP.tot]];

/** Onzichtbaar deksel op het water in de kuip, zie `bouwBoot.ts`. */
export const bouwDeksel = () => dek(KUIPRAND, 0.02);

export function bouwRomp(): Vorm[] {
  const huid = mantel(omtrek(), ONDER.map(({ y, smal, terug }) => ({
    y, plek: ([x, z]: Punt): Punt => [x * smal, z < RONDING ? RONDING + (z - RONDING) * terug : Math.min(z, ACHTER * (0.9 + smal / 10))],
  })), BLAUW);
  const kim = () => HOOG.boord - 0.07;
  return [
    huid, boegband(),
    dek(omtrek(), HOOG.boord, KUIPRAND),
    dek(boegrand(OPLOOP.tot).slice(1, -1).filter(([, z]) => z < KUIP.van), HOOG.boegdek),
    rand(boegrand(OPLOOP.van), boeghoogte, UITSTAP, 0.032, BLAUW),
    rand(boegrand(-3), kim, 0.035, 0.07, RUBBER),
    rand(hekrand(4.9), kim, 0.03, 0.06, RUBBER),
    // De blauwe stootlijst langs het gangboord.
    ...[-1, 1].map((kant) => doos([0.05, 0.06, 7.9], [kant * (HALF + 0.015), HOOG.boord - 0.052, 0.95], BLAUW)),
  ];
}
