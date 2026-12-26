import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { Oppervlak } from '../../basis/oppervlak';
import { patroon } from '../../basis/tekenvel';
import { doos, stang } from '../../basis/vormen';
import { DONKERSTAAL } from '../../onderdelen/verven';
import { DAK, dakhoogte, dakstukken, DAKVLAKKEN, dakvlak, verdeelRand } from './dakplan';

/** Lichtgrijs metaal met een opstaande naad om de veertig centimeter. */
const ribben = () => patroon([64, 16], [0.8, 0.8], (stift) => {
  stift.fillStyle = '#d3d6d5';
  stift.fillRect(0, 0, 64, 16);
  for (const x of [0, 32]) {
    stift.fillStyle = '#f0f2f0';
    stift.fillRect(x + 10, 0, 3, 16);
    stift.fillStyle = '#9da3a4';
    stift.fillRect(x + 13, 0, 4, 16);
  }
});

const RAND_M = 0.45;

/** Alle dakvlakken en de lichte rand eromheen, in één tekenopdracht. De naden lopen met de helling mee. */
function dakvorm(): THREE.BufferGeometry {
  const vlak = new Oppervlak();
  for (const { vlak: nummer, stuk } of dakstukken()) {
    const [a, b, c] = DAKVLAKKEN[nummer]!;
    const steil = Math.hypot(a, b);
    const [dv, du] = steil > 0.01 ? [a / steil, b / steil] : [0, 1];
    const hoek = ([v, u]: Punt) => [v, a * v + b * u + c, u] as const;
    const uv = ([v, u]: Punt): Punt => [v * du - u * dv, v * dv + u * du];
    for (let i = 1; i < stuk.length - 1; i++) {
      const drie = [stuk[0]!, stuk[i + 1]!, stuk[i]!, stuk[0]!] as const;
      vlak.vierhoek([hoek(drie[0]), hoek(drie[1]), hoek(drie[2]), hoek(drie[3])], [uv(drie[0]), uv(drie[1]), uv(drie[2]), uv(drie[3])]);
    }
  }
  DAK.forEach((begin, i) => {
    const punten = verdeelRand(begin, DAK[(i + 1) % DAK.length]!, 200);
    for (let k = 1; k < punten.length; k++) {
      const [a, b] = [punten[k - 1]!, punten[k]!];
      const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      // Net voor het glas, zodat de dakrand van opzij dikte heeft.
      const [nv, nu] = [((b[1] - a[1]) / lengte) * 0.14, (-(b[0] - a[0]) / lengte) * 0.14];
      const [ha, hb] = [dakhoogte(a) + 0.02, dakhoogte(b) + 0.02];
      vlak.vierhoek(
        [[a[0] + nv, ha - RAND_M, a[1] + nu], [b[0] + nv, hb - RAND_M, b[1] + nu], [b[0] + nv, hb, b[1] + nu], [a[0] + nv, ha, a[1] + nu]],
        [[0.25, 0], [0.25, 0], [0.25, 0], [0.25, 0]],
      );
      vlak.vierhoek(
        [[a[0] + nv, ha, a[1] + nu], [b[0] + nv, hb, b[1] + nu], [b[0], hb, b[1]], [a[0], ha, a[1]]],
        [[0.25, 0], [0.25, 0], [0.25, 0], [0.25, 0]],
      );
    }
  });
  return vlak.bouw();
}

/** Stalen balken waar een uitsparing tot aan de gevel open is; ze maken de dakrand af. */
const BALKEN: readonly (readonly [Punt, Punt])[] = [
  [[6.8, -78.5], [9.2, -72.5]], [[-3, -78.8], [-3, -72.5]],
  [[16.8, -45.6], [18, -40.5]], [[6, -45.9], [6, -40.5]],
  [[24.4, -13.4], [25.8, -7.5]], [[17, -13.6], [17, -7.5]], [[9, -13.8], [9, -1]], [[0, -14.1], [0, -1]], [[-9, -14.4], [-9, -1]],
  [[-51.4, -24.7], [-50.5, -28.5]],
  [[-42.8, -60], [-43.6, -56.2]],
];

function zonnepanelen(plaats: Bouwplaats) {
  for (let u = -70; u < 6; u += 3.4) {
    for (let v = -34; v < 6; v += 9) {
      const hoeken = [-4.4, 4.4].flatMap((dv) => [-1.4, 1.4].map((du): Punt => [v + dv, u + du]));
      if (!hoeken.every((punt) => dakvlak(punt) === 0 && ligtIn(punt, DAK))) continue;
      const y = dakhoogte([v, u]) + 0.3;
      plaats.lak(doos([8.4, 0.05, 1.7], [v, y, u], { kleur: '#18263f', ruw: 0.2, metaal: 0.4 }, { draai: [10, 0, 0] }));
    }
  }
}

export function bouwDak(plaats: Bouwplaats) {
  const dak = new THREE.Mesh(dakvorm(), new THREE.MeshStandardMaterial({
    map: ribben(), roughness: 0.75, metalness: 0.1, vertexColors: true, side: THREE.DoubleSide,
  }));
  dak.castShadow = dak.receiveShadow = true;
  plaats.los(dak);
  for (const [a, b] of BALKEN) {
    plaats.lak(stang([a[0], dakhoogte(a) - 0.3, a[1]], [b[0], dakhoogte(b) - 0.3, b[1]], 0.2, DONKERSTAAL, 4));
  }
  zonnepanelen(plaats);
}
