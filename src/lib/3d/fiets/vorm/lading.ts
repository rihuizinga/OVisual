import * as THREE from 'three';
import type { Bouwsel } from './bouwsel';
import { achteras, vooras } from './frame';
import type { Fietssoort } from './soorten';

/** Peuter in het kinderzitje, met een helm op en de voeten in de steunen. */
function bouwKind(b: Bouwsel, soort: Fietssoort) {
  const [, h, v] = achteras(soort);
  const zit = h * 2 + 0.2;
  b.bol([0, zit + 0.17, v - 0.08], [0.115, 0.19, 0.095], 'jas', 8);
  b.bol([0, zit + 0.43, v - 0.055], [0.082, 0.1, 0.09], 'huid', 8);
  const helm = new THREE.SphereGeometry(0.112, 10, 4, 0, Math.PI * 2, 0, Math.PI * 0.5);
  b.vorm(helm.rotateX(0.18).translate(0, zit + 0.445, 0.06 - v), 'helm');
  for (const kant of [-1, 1]) {
    b.bol([kant * 0.032, zit + 0.44, v + 0.026], [0.011, 0.014, 0.008], 'zwart', 5);
    b.buis([kant * 0.06, zit + 0.03, v - 0.06], [kant * 0.1, zit + 0.04, v + 0.12], 0.05, 'broek', 6, 0.043);
    b.buis([kant * 0.1, zit + 0.05, v + 0.12], [kant * 0.145, zit - 0.35, v + 0.14], 0.043, 'broek', 6, 0.034);
    b.doos([kant * 0.147, zit - 0.355, v + 0.165], [0.06, 0.055, 0.13], 'wit');
    b.buis([kant * 0.1, zit + 0.27, v - 0.07], [kant * 0.135, zit + 0.13, v + 0.03], 0.036, 'jas', 6, 0.032);
    b.buis([kant * 0.135, zit + 0.13, v + 0.03], [kant * 0.05, zit + 0.11, v + 0.12], 0.032, 'jas', 6, 0.026);
    b.bol([kant * 0.04, zit + 0.11, v + 0.13], [0.026, 0.026, 0.03], 'huid', 5);
  }
}

/** Boodschappen in de laadbak: een doos, een tas met brood en prei, en een bal op het bankje. */
function bouwBoodschappen(b: Bouwsel, soort: Fietssoort) {
  const [bodem, voor] = [0.32, vooras(soort)[2] - soort.voorwiel - 0.03];
  const bank = soort.balhoofd[0][2] + 0.24;
  b.doos([-0.1, bodem + 0.17, voor - 0.13], [0.22, 0.34, 0.2], 'karton');
  b.doos([-0.1, bodem + 0.341, voor - 0.13], [0.05, 0.002, 0.2], 'papier');
  b.doos([0.11, bodem + 0.18, voor - 0.13], [0.17, 0.36, 0.17], 'papier');
  for (const [x, z, ver] of [[0.07, 0.1, 0.03], [0.1, 0.15, -0.02]] as const) {
    b.buis([x, bodem + 0.3, voor - z], [x + ver, bodem + 0.56, voor - z + ver], 0.03, 'brood', 6, 0.022);
  }
  b.buis([0.15, bodem + 0.3, voor - 0.13], [0.17, bodem + 0.46, voor - 0.12], 0.016, 'wit', 5);
  b.buis([0.17, bodem + 0.46, voor - 0.12], [0.2, bodem + 0.6, voor - 0.09], 0.016, 'groen', 5, 0.04);
  b.bol([0.02, bodem + 0.32, bank], [0.1, 0.1, 0.1], 'helm', 8);
}

/** Wat iemand meeneemt die op weg is. Een fiets in het rek is leeg. */
export function bouwLading(b: Bouwsel, soort: Fietssoort) {
  if (soort.extra.includes('kinderzitje')) bouwKind(b, soort);
  if (soort.extra.includes('bak')) bouwBoodschappen(b, soort);
}
