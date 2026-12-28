import * as THREE from 'three';
import type { Fietstype } from '../typen';
import { maakBouwsel, type Bouwsel, type Fietspunt, type Stof } from './bouwsel';
import { achteras, vooras } from './frame';
import { FIETSSOORTEN, type Fietssoort } from './soorten';
import { handvat } from './stuur';

/** Platte strook tussen twee punten, van opzij gezien even dik als een buis. */
function strook(b: Bouwsel, [r1, h1, v1]: Fietspunt, [r2, h2, v2]: Fietspunt, dik: number, stof: Stof) {
  const lengte = Math.hypot(h2 - h1, v2 - v1) || 1;
  const [dh, dv] = [((v2 - v1) / lengte) * dik, (-(h2 - h1) / lengte) * dik];
  const plekken = [[r1, h1 + dh, v1 + dv], [r1, h1 - dh, v1 - dv], [r2, h2 - dh, v2 - dv], [r2, h2 + dh, v2 + dv]];
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken.flatMap(([r, h, v]) => [r!, h!, -v!]), 3));
  vorm.setIndex([0, 1, 2, 0, 2, 3]);
  vorm.computeVertexNormals();
  b.vorm(vorm, stof);
}

/** Wiel dat ook recht van voren dikte heeft. Op afstand is dat een ring met een loopvlak eromheen. */
function eenvoudigWiel(b: Bouwsel, [rechts, hoog, vooruit]: Fietspunt, straal: number, band: number, fijn: 0 | 1) {
  const zet = (vorm: THREE.BufferGeometry, stof: Stof) => b.vorm(vorm.rotateY(Math.PI / 2).translate(rechts, hoog, -vooruit), stof);
  if (!fijn) {
    zet(new THREE.RingGeometry(straal - band * 1.6, straal, 9, 1), 'rubber');
    zet(new THREE.CylinderGeometry(straal, straal, band, 9, 1, true).rotateX(Math.PI / 2), 'rubber');
    return;
  }
  zet(new THREE.TorusGeometry(straal - band / 2, band / 2, 3, 22), 'rubber');
  zet(new THREE.RingGeometry(straal - band * 1.45, straal - band * 0.9, 22, 1), 'chroom');
  for (let i = 0; i < 7; i++) zet(new THREE.PlaneGeometry(0.003, (straal - band) * 2).rotateZ((i * Math.PI) / 7), 'chroom');
  b.buis([rechts - 0.05, hoog, vooruit], [rechts + 0.05, hoog, vooruit], 0.018, 'chroom', 5);
}

/** Spatbord: een gebogen strook over het wiel, van voor naar achter. */
function spatbord(b: Bouwsel, [rechts, hoog, vooruit]: Fietspunt, straal: number, [van, tot]: readonly [number, number], stof: Stof) {
  const boog = new THREE.CylinderGeometry(straal + 0.018, straal + 0.018, 0.05, 8, 1, true, van, tot - van);
  b.vorm(boog.rotateZ(Math.PI / 2).translate(rechts, hoog, -vooruit), stof);
}

/** De lijnen van het frame, van achteras tot voorvork. */
function framelijnen({ trapas, zadel, balhoofd: [onder, boven], frame, ...soort }: Fietssoort): [Fietspunt, Fietspunt][] {
  const klem: Fietspunt = [0, zadel[1] - 0.06, zadel[2] + 0.02];
  const midden: Fietspunt = [0, (trapas[1] + klem[1]) / 2 - 0.02, (trapas[2] + klem[2]) / 2];
  const as = achteras({ ...soort, trapas, zadel, balhoofd: [onder, boven], frame });
  const voor = vooras({ ...soort, trapas, zadel, balhoofd: [onder, boven], frame });
  const bovenbuis: [Fietspunt, Fietspunt] = frame === 'stang' ? [[0, klem[1] - 0.08, klem[2]], boven] : [midden, boven];
  return [[trapas, klem], [trapas, onder], bovenbuis, [trapas, as], [[0, klem[1] - 0.1, klem[2]], as], [onder, voor], [onder, boven]];
}

/** Fiets op afstand: 1 is een paar meter verderop, 0 achter in de stalling. Zelfde silhouet, een fractie van de driehoeken. */
export function vormVeraf(type: Fietstype, fijn: 0 | 1): THREE.BufferGeometry {
  const soort = FIETSSOORTEN[type];
  const b = maakBouwsel();
  eenvoudigWiel(b, vooras(soort), soort.voorwiel, soort.band, fijn);
  eenvoudigWiel(b, achteras(soort), soort.wiel, soort.band, fijn);
  for (const [van, naar] of framelijnen(soort)) {
    if (fijn) b.buis(van, naar, 0.016, 'lak', 5);
    else strook(b, van, naar, 0.018, 'lak');
  }
  const [, hoog, vooruit] = soort.zadel;
  const kop: Fietspunt = [0, soort.stuur.hoog, soort.balhoofd[1][2]];
  strook(b, soort.balhoofd[1], kop, 0.014, 'chroom');
  for (const kant of [-1, 1] as const) {
    if (fijn) b.buis(kop, handvat(soort, kant), 0.013, 'zwart', 5);
    else b.vorm(new THREE.PlaneGeometry(soort.stuur.breed, 0.03).translate((kant * soort.stuur.breed) / 2, kop[1], -kop[2]), 'zwart');
  }
  if (fijn) b.vorm(new THREE.CylinderGeometry(0.025, 0.085, 0.27, 6)
    .scale(1, 1, 0.42).rotateX(-Math.PI / 2).translate(0, hoog - 0.03, -vooruit), 'leer');
  else strook(b, [0, hoog - 0.02, vooruit - 0.15], [0, hoog - 0.02, vooruit + 0.12], 0.03, 'leer');
  const [, ah, av] = achteras(soort);
  const { trapas } = soort;
  if (soort.kettingkast) strook(b, [0.05, trapas[1], trapas[2] + 0.09], [0.05, ah, av - 0.03], fijn ? 0.055 : 0.045, 'zwart');
  if (soort.drager) b.vorm(new THREE.PlaneGeometry(0.13, 0.5).rotateX(-Math.PI / 2).translate(0, ah * 2 + 0.06, -av + 0.05), 'zwart');
  if (fijn && soort.jasbeschermer) for (const kant of [-0.035, 0.035]) {
    const waaier = new THREE.CircleGeometry(soort.wiel, 6, Math.PI * 0.3, Math.PI * 0.42);
    b.vorm(waaier.rotateY(Math.PI / 2).translate(kant, ah, -av), 'zwart');
  }
  if (fijn && soort.kettingkast) {
    spatbord(b, vooras(soort), soort.voorwiel, [Math.PI * 0.5, Math.PI * 1.25], 'zwart');
    spatbord(b, achteras(soort), soort.wiel, [Math.PI * 0.75, Math.PI * 1.6], 'zwart');
  }
  if (soort.extra.includes('kinderzitje')) {
    b.doos([0, ah * 2 + 0.34, av - 0.2], [0.26, 0.5, 0.05], 'kunststof');
    b.doos([0, ah * 2 + 0.14, av - 0.08], [0.3, 0.12, 0.26], 'kunststof');
  }
  if (soort.extra.includes('krat')) b.doos([0, soort.voorwiel * 2 + 0.2, soort.basis / 2], [0.38, 0.24, 0.29], 'hout');
  return b.klaar();
}

/** Fiets achter in een grote zaal: wielen, frame, stuur en zadel als platte stroken. */
export function vormVerst(type: Fietstype): THREE.BufferGeometry {
  const soort = FIETSSOORTEN[type];
  const b = maakBouwsel();
  for (const [[rechts, hoog, vooruit], straal] of [[vooras(soort), soort.voorwiel], [achteras(soort), soort.wiel]] as const) {
    const ring = new THREE.RingGeometry(straal - soort.band * 1.8, straal, 7, 1);
    b.vorm(ring.rotateY(Math.PI / 2).translate(rechts, hoog, -vooruit), 'rubber');
  }
  for (const i of [0, 1, 3]) strook(b, ...framelijnen(soort)[i]!, 0.022, 'lak');
  const [, zadel, vooruit] = soort.zadel;
  const kop: Fietspunt = [0, soort.stuur.hoog, soort.balhoofd[1][2]];
  strook(b, vooras(soort), kop, 0.018, 'chroom');
  b.vorm(new THREE.PlaneGeometry(soort.stuur.breed * 2, 0.04).translate(0, kop[1], -kop[2]), 'zwart');
  strook(b, [0, zadel - 0.02, vooruit - 0.15], [0, zadel - 0.02, vooruit + 0.12], 0.035, 'leer');
  return b.klaar();
}
