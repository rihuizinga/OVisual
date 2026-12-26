import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import { plaat } from '../../../spoor/vlakken';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { Oppervlak } from '../../basis/oppervlak';
import { maakToeval, patroon } from '../../basis/tekenvel';
import { GEVEL_Y } from '../plan';
import { cirkel, DAKRAAM } from '../plafond/vorm';
import { DAK, DAKGAT, dakhoogte, DAKRAND, PATIO_Y, verdeelRand } from './dakplan';

/** Een strook glas is zo breed; om en om staan ze iets naar voren. */
const STROOK_M = 1.2;
const VOUW_M = 0.16;

/** Smalle staande stroken donker glas: bijna zwart met een groene zweem. */
const stroken = () => patroon([512, 256], [9.6, 4], (stift) => {
  const toeval = maakToeval(41);
  const tinten = ['#0d1412', '#141e1b', '#182622', '#1f322c', '#121a19', '#23382f', '#2c463c', '#0a0f0e', '#38564a'];
  for (let x = 0; x < 512; x += 32) {
    for (const [y, h] of [[0, 128], [128, 128]] as const) {
      const verloop = stift.createLinearGradient(x, y, x + 32, y + h);
      const tint = tinten[Math.floor(toeval() * tinten.length)]!;
      verloop.addColorStop(0, tint);
      verloop.addColorStop(1, tinten[Math.floor(toeval() * 5)]!);
      stift.fillStyle = verloop;
      stift.fillRect(x, y, 32, h);
    }
    stift.fillStyle = 'rgba(214, 226, 220, 0.55)';
    stift.fillRect(x, 0, 2, 256);
    stift.fillStyle = 'rgba(4, 7, 9, 0.8)';
    stift.fillRect(x + 30, 0, 2, 256);
  }
  stift.fillStyle = 'rgba(5, 8, 10, 0.55)';
  stift.fillRect(0, 0, 512, 5);
});

export const maakGlasstof = () => new THREE.MeshStandardMaterial({
  map: stroken(), roughness: 0.22, metalness: 0.35, vertexColors: true, side: THREE.DoubleSide,
});

/** Licht gevouwen glas van `onder` tot aan het dak. */
function gevouwen(glas: Oppervlak, rond: readonly Punt[], onder: number) {
  let weg = 0;
  rond.forEach((a, i) => {
    const b = rond[(i + 1) % rond.length]!;
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const punten = verdeelRand(a, b, STROOK_M);
    const uit = (punt: Punt, k: number): Punt => {
      const ver = k % 2 === 1 && k < punten.length - 1 ? VOUW_M : 0;
      return [punt[0] - ((b[1] - a[1]) / lengte) * ver, punt[1] + ((b[0] - a[0]) / lengte) * ver];
    };
    for (let k = 1; k < punten.length; k++) {
      const [p, q] = [punten[k - 1]!, punten[k]!];
      const [[pv, pu], [qv, qu]] = [uit(p, k - 1), uit(q, k)];
      const [hp, hq, verder] = [dakhoogte(p), dakhoogte(q), weg + Math.hypot(q[0] - p[0], q[1] - p[1])];
      glas.vierhoek(
        [[pv, onder, pu], [qv, onder, qu], [qv, hq, qu], [pv, hp, pu]],
        [[weg, onder], [verder, onder], [verder, hq], [weg, hp]],
        [0.85, 0.85, 1, 1],
      );
      weg = verder;
    }
  });
}

/** Het kantoor boven de hal: glas rondom en in de uitsparingen, op een plaat die over de hal steekt. */
export function bouwKantoorglas(plaats: Bouwplaats, stof: THREE.Material) {
  const glas = new Oppervlak();
  gevouwen(glas, DAK, PATIO_Y);
  gevouwen(glas, DAKGAT, PATIO_Y);
  const muur = new THREE.Mesh(glas.bouw(), stof);
  muur.castShadow = muur.receiveShadow = true;
  plaats.los(muur);
  const materiaal = new THREE.MeshStandardMaterial({ color: '#8d9391', roughness: 0.7, metalness: 0.2 });
  const gaten = [cirkel(DAKRAAM.v, DAKRAAM.u, DAKRAAM.r + 0.2)];
  const vloer = plaat(DAKRAND, { onder: GEVEL_Y, dikte: PATIO_Y - GEVEL_Y, materiaal, gaten });
  vloer.castShadow = vloer.receiveShadow = true;
  plaats.los(vloer);
}
