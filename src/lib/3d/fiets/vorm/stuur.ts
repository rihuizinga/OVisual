import * as THREE from 'three';
import type { Bouwsel, Fietspunt } from './bouwsel';
import { vooras } from './frame';
import type { Fietssoort } from './soorten';
import { bouwSpatbord, type Fijnheid } from './wielen';

/** Midden van elk handvat. */
export function handvat({ balhoofd: [, boven], stuur }: Fietssoort, kant: -1 | 1): Fietspunt {
  return [kant * stuur.breed, stuur.hoog, boven[2] - stuur.terug];
}

function bouwStuurbocht(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  const { balhoofd: [onder, boven], stuur } = soort;
  const zijden = fijn === 2 ? 10 : fijn === 1 ? 5 : 3;
  const schuin = (boven[2] - onder[2]) / (boven[1] - onder[1]);
  const kop: Fietspunt = [0, stuur.hoog + 0.015, boven[2] + schuin * (stuur.hoog - boven[1])];
  b.buis(boven, kop, 0.013, soort.frame === 'vouw' ? 'zwart' : 'chroom', zijden);
  for (const kant of [-1, 1] as const) {
    const { lijn, begin, eind } = stuurhelft(soort, kant, kop);
    b.bocht(lijn, 0.011, 'chroom', fijn === 2 ? 28 : fijn === 1 ? 8 : 4, zijden);
    b.buis(begin, eind, 0.0165, 'leer', fijn === 2 ? 14 : zijden);
    if (fijn === 2) bouwRemhendel(b, begin, eind, kant, stuur.terug > 0.1);
  }
  if (fijn === 2) bouwBel(b, soort, kop);
}

/** Bocht van de stuurpen naar het handvat: naar buiten en dan naar je toe, of recht. */
function stuurhelft(soort: Fietssoort, kant: -1 | 1, kop: Fietspunt): { lijn: Fietspunt[]; begin: Fietspunt; eind: Fietspunt } {
  const [r, h, v] = handvat(soort, kant);
  if (soort.stuur.terug <= 0.1) {
    return {
      lijn: [kop, [kant * 0.12, h + 0.012, kop[2]], [r + kant * 0.06, h, v]], begin: [r - kant * 0.055, h, v],
      eind: [r + kant * 0.065, h, v],
    };
  }
  const [begin, eind]: [Fietspunt, Fietspunt] = [[r, h, v + 0.055], [r + kant * 0.006, h - 0.008, v - 0.066]];
  return {
    begin, eind,
    lijn: [
      kop, [kant * 0.05, kop[1] + 0.002, kop[2] + 0.012], [kant * 0.14, kop[1] + 0.014, kop[2] + 0.022],
      [kant * (soort.stuur.breed - 0.06), h + 0.024, kop[2] - 0.02], [r - kant * 0.008, h + 0.01, (kop[2] + v) / 2 + 0.02], begin, eind,
    ],
  };
}

function bouwRemhendel(b: Bouwsel, [r, h, v]: Fietspunt, eind: Fietspunt, kant: number, krom: boolean) {
  const uit: Fietspunt = krom ? [eind[0] + kant * 0.034, h - 0.02, eind[2] + 0.03] : [eind[0] - kant * 0.02, h - 0.03, v + 0.055];
  const midden: Fietspunt = krom ? [r + kant * 0.034, h - 0.012, v - 0.02] : [r + kant * 0.02, h - 0.02, v + 0.05];
  b.bocht([[r - (krom ? 0 : kant * 0.03), h - 0.004, v + (krom ? 0.03 : 0.012)], midden, uit], 0.0045, 'chroom', 10, 6);
}

function bouwBel(b: Bouwsel, { stuur }: Fietssoort, kop: Fietspunt) {
  const plek: Fietspunt = [-stuur.breed * 0.55, stuur.hoog + (stuur.terug > 0.1 ? 0.045 : 0.025), kop[2] + (stuur.terug > 0.1 ? 0.012 : 0)];
  const dop = new THREE.SphereGeometry(0.028, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(plek[0], plek[1], -plek[2]);
  b.vorm(dop, 'chroom');
  b.vorm(new THREE.CylinderGeometry(0.0285, 0.0285, 0.006, 20).translate(plek[0], plek[1] - 0.002, -plek[2]), 'zwart');
  b.doos([plek[0] + 0.03, plek[1] - 0.004, plek[2] - 0.012], [0.02, 0.005, 0.01], 'zwart');
}

function bouwKoplamp(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  const [onder, boven] = soort.balhoofd;
  const [hoog, vooruit] = [(onder[1] + boven[1]) / 2 + 0.01, (onder[2] + boven[2]) / 2 + 0.075];
  if (fijn === 0) return b.doos([0, hoog, vooruit], [0.05, 0.05, 0.05], 'licht');
  const z = fijn === 2 ? 20 : 8;
  const kap = new THREE.CylinderGeometry(0.036, 0.022, 0.07, z).rotateX(-Math.PI / 2).translate(0, hoog, -vooruit);
  b.vorm(kap, 'chroom');
  b.vorm(new THREE.CylinderGeometry(0.0315, 0.0315, 0.004, z).rotateX(-Math.PI / 2).translate(0, hoog, -vooruit - 0.036), 'licht');
  b.buis([0, hoog - 0.01, vooruit - 0.02], [0, hoog - 0.02, vooruit - 0.075], 0.006, 'zwart', 6);
}

function bouwVork(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  const [, h, v] = vooras(soort);
  const z = fijn === 2 ? 10 : fijn === 1 ? 5 : 3;
  const onder: Fietspunt = soort.frame === 'bak' ? [0, 0.55, 0.68] : soort.balhoofd[0];
  const kroon: Fietspunt = [0, Math.max(h + soort.voorwiel + 0.02, onder[1] - 0.02), onder[2] + 0.005];
  for (const kant of [-1, 1]) {
    // De vork buigt onderaan naar voren.
    b.bocht([
      [kant * 0.034, kroon[1], kroon[2]], [kant * 0.045, (kroon[1] + h) / 2 + 0.03, (kroon[2] + v) / 2 - 0.028], [kant * 0.052, h, v],
    ], 0.0105, 'lak', fijn === 2 ? 14 : fijn === 1 ? 6 : 2, z);
  }
  b.doos([0, kroon[1], kroon[2]], [0.09, 0.026, 0.034], 'lak');
  if (soort.spatborden) bouwSpatbord(b, vooras(soort), soort.voorwiel + 0.022, [-105, 28], fijn);
  if (fijn === 2 && soort.spatborden) {
    for (const kant of [-1, 1]) b.buis([kant * 0.055, h, v], [kant * 0.027, h - 0.05, v - soort.voorwiel - 0.02], 0.0025, 'chroom', 5);
  }
}

/** Alles wat meedraait met het stuur, behalve het voorwiel zelf. */
export function bouwVoorkant(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  bouwStuurbocht(b, soort, fijn);
  bouwVork(b, soort, fijn);
  bouwKoplamp(b, soort, fijn);
}

/** Draaias van het stuur: een punt en een richting omhoog, in de assen van three.js. */
export function stuuras({ balhoofd: [onder, boven], frame }: Fietssoort): { punt: THREE.Vector3; as: THREE.Vector3 } {
  const punt = new THREE.Vector3(0, onder[1], -onder[2]);
  const as = new THREE.Vector3(0, boven[1] - onder[1], -(boven[2] - onder[2])).normalize();
  return frame === 'bak' ? { punt, as: new THREE.Vector3(0, 1, 0) } : { punt, as };
}
