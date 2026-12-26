import * as THREE from 'three';
import type { Bouwsel, Fietspunt } from './bouwsel';
import { achteras, vooras } from './frame';
import type { Fietssoort } from './soorten';
import type { Fijnheid } from './wielen';

/** Bak van latjes: een krat, een mand of de rand van een kinderzitje. */
function bouwKrat(b: Bouwsel, [, hoog, vooruit]: Fietspunt, [breed, hoogte, lang]: Fietspunt, stof: 'zwart' | 'hout', fijn: Fijnheid) {
  const latten = fijn === 2 ? 4 : 2;
  const dik = 0.008;
  b.doos([0, hoog, vooruit], [breed, dik, lang], stof);
  for (let i = 0; i < latten; i++) {
    const h = hoog + (hoogte * (i + 1)) / latten - hoogte / latten / 2.6;
    const hoogLat = (hoogte / latten) * 0.62;
    for (const kant of [-1, 1]) {
      b.doos([(kant * breed) / 2, h, vooruit], [dik, hoogLat, lang], stof);
      b.doos([0, h, vooruit + (kant * lang) / 2], [breed, hoogLat, dik], stof);
    }
  }
  if (fijn === 0) return;
  for (const kant of [-1, 1]) for (const eind of [-1, 1]) {
    b.doos([(kant * breed) / 2, hoog + hoogte / 2, vooruit + (eind * lang) / 2], [dik * 2, hoogte, dik * 2], stof);
  }
}

/** Kuip in U-vorm, van boven gezien, een stuk omhoog getrokken. */
function kuip(breed: number, diep: number, hoogte: number, fijn: Fijnheid) {
  const [r, dik] = [0.07, 0.022];
  const vorm = new THREE.Shape();
  const half = breed / 2;
  vorm.moveTo(-half, diep).lineTo(-half, r).quadraticCurveTo(-half, 0, -half + r, 0).lineTo(half - r, 0).quadraticCurveTo(half, 0, half, r);
  vorm.lineTo(half, diep).lineTo(half - dik, diep).lineTo(half - dik, r).quadraticCurveTo(half - dik, dik, half - r, dik);
  vorm.lineTo(-half + r, dik).quadraticCurveTo(-half + dik, dik, -half + dik, r).lineTo(-half + dik, diep).closePath();
  const ronding = fijn === 2 ? { bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 } : { bevelEnabled: false };
  return new THREE.ExtrudeGeometry(vorm, { depth: hoogte, curveSegments: fijn === 2 ? 8 : 3, ...ronding }).rotateX(-Math.PI / 2);
}

/** Kinderzitje achterop, met rugleuning, hoofdsteun, voetsteunen en riempjes. */
function bouwKinderzitje(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  const [, h, v] = achteras(soort);
  const zit = h * 2 + 0.15;
  const achter = v - 0.2;
  b.doos([0, zit - 0.05, v - 0.02], [0.05, 0.08, 0.2], 'zwart');
  b.doos([0, zit, v - 0.03], [0.28, 0.04, 0.27], 'kunststof');
  if (fijn === 0) return b.doos([0, zit + 0.23, achter], [0.29, 0.46, 0.035], 'kunststof', 0.16);
  b.vorm(kuip(0.32, 0.27, 0.17, fijn).translate(0, zit - 0.015, -achter), 'kunststof');
  b.vorm(kuip(0.3, 0.11, 0.33, fijn).rotateX(0.16).translate(0, zit + 0.13, -achter - 0.012), 'kunststof');
  b.vorm(kuip(0.27, 0.15, 0.13, fijn).rotateX(0.16).translate(0, zit + 0.43, -achter + 0.036), 'kunststof');
  for (const kant of [-1, 1]) {
    b.buis([kant * 0.13, zit, v + 0.08], [kant * 0.15, zit - 0.32, v + 0.15], 0.028, 'kunststof', fijn === 2 ? 12 : 5, 0.022);
    b.doos([kant * 0.15, zit - 0.34, v + 0.17], [0.085, 0.022, 0.15], 'kunststof');
    b.buis([kant * 0.05, zit + 0.42, achter - 0.008], [kant * 0.05, zit + 0.06, achter + 0.055], 0.011, 'zwart', 4);
  }
  b.doos([0, zit + 0.03, v - 0.03], [0.22, 0.03, 0.22], 'rood');
  b.doos([0, zit + 0.26, achter - 0.005], [0.2, 0.36, 0.035], 'rood', 0.16);
}

function bouwLaadbak(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  const [voor, achter] = [vooras(soort)[2] - soort.voorwiel - 0.03, soort.balhoofd[0][2] + 0.1];
  const [onder, boven] = [0.31, 0.74];
  const lang = voor - achter;
  const midden = (voor + achter) / 2;
  b.doos([0, onder, midden], [0.46, 0.02, lang], 'hout');
  const wand = (kant: number) => {
    const vorm = new THREE.Shape([[-lang / 2, 0], [lang / 2, 0], [lang / 2 + 0.05, boven - onder - 0.08], [-lang / 2 - 0.05, boven - onder]]
      .map(([x, y]) => new THREE.Vector2(x, y)));
    b.vorm(new THREE.ExtrudeGeometry(vorm, { depth: 0.014, bevelEnabled: false })
      .rotateY(Math.PI / 2).rotateZ(-kant * 0.12).translate(kant * 0.23, onder, -midden), 'hout');
  };
  wand(-1);
  wand(1);
  b.doos([0, (onder + boven) / 2, achter - 0.02], [0.52, boven - onder, 0.014], 'hout', 0.1);
  b.doos([0, (onder + boven) / 2 - 0.04, voor + 0.02], [0.52, boven - onder - 0.08, 0.014], 'hout', -0.1);
  if (fijn === 0) return;
  b.doos([0, onder + 0.17, achter + 0.14], [0.42, 0.02, 0.2], 'hout');
  b.doos([0, onder + 0.2, achter + 0.14], [0.4, 0.035, 0.19], 'kunststof');
  for (const kant of [-1, 1]) b.buis([kant * 0.28, boven, achter - 0.03], [kant * 0.28, boven - 0.08, voor + 0.05], 0.011, 'zwart', 6);
}

/** Uitrusting die aan het frame vastzit. */
export function bouwAchterop(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  if (soort.extra.includes('kinderzitje')) bouwKinderzitje(b, soort, fijn);
  if (soort.extra.includes('bak')) bouwLaadbak(b, soort, fijn);
  if (soort.extra.includes('tassen')) {
    const [, h, v] = achteras(soort);
    for (const kant of [-1, 1]) b.doos([kant * 0.14, h + 0.18, v - 0.06], [0.11, 0.3, 0.32], 'kunststof');
  }
}

/** Uitrusting die meedraait met het stuur. */
export function bouwVoorop(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  const [, h, v] = vooras(soort);
  const top = h * 2 + 0.07;
  if (soort.extra.includes('voordrager')) {
    b.doos([0, top, v + 0.02], [0.3, 0.012, 0.3], 'zwart');
    for (const kant of [-1, 1]) b.buis([kant * 0.055, h, v], [kant * 0.12, top, v + 0.08], 0.006, 'zwart', fijn === 2 ? 7 : 3);
  }
  if (soort.extra.includes('krat')) bouwKrat(b, [0, top + 0.012, v + 0.02], [0.38, 0.24, 0.29], 'hout', fijn);
  if (soort.extra.includes('mand')) bouwKrat(b, [0, top + 0.06, v + 0.01], [0.32, 0.2, 0.22], 'zwart', fijn);
}

/** Poten die de fiets rechtop houden, uitgeklapt getekend rond het draaipunt op de grondlijn. */
export function bouwStandaard(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  const z = fijn === 2 ? 8 : 3;
  const [, h, v] = soort.trapas;
  if (soort.standaard === 'dubbel') {
    for (const kant of [-1, 1]) {
      b.buis([kant * 0.03, h - 0.02, v - 0.09], [kant * 0.15, 0.012, v - 0.13], 0.0095, 'zwart', z);
      b.buis([kant * 0.15, 0.01, v - 0.17], [kant * 0.15, 0.01, v - 0.08], 0.009, 'zwart', z);
    }
    return;
  }
  b.buis([-0.035, h - 0.01, v - 0.08], [-0.19, 0.018, v - 0.14], 0.0085, 'chroom', z);
  b.buis([-0.19, 0.018, v - 0.14], [-0.21, 0.012, v - 0.145], 0.011, 'rubber', z);
}

/** Kettingslot, om het frame geslagen als de fiets op slot staat. */
export function bouwKettingslot(b: Bouwsel, soort: Fietssoort) {
  const [, h, v] = achteras(soort);
  const midden = v + soort.wiel * 0.72;
  b.bocht([
    [0.05, h + 0.2, midden + 0.08], [0.09, h + 0.05, midden], [0.06, h - 0.08, midden - 0.03],
    [-0.06, h - 0.07, midden - 0.03], [-0.09, h + 0.06, midden], [-0.03, h + 0.2, midden + 0.08], [0.05, h + 0.2, midden + 0.08],
  ], 0.013, 'zwart', 40, 8);
  b.doos([0.095, h + 0.06, midden + 0.01], [0.03, 0.065, 0.05], 'chroom');
}
