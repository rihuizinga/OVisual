import * as THREE from 'three';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { doos } from '../../basis/vormen';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { STAAL, ZWART } from '../../onderdelen/verven';
import { GLASWAND, VLUCHTDEUREN } from './plan';

const DEURBREED_M = 1.9;
const TEKST = 'Geen doorgang, vluchtdeur';

/** Groen bordje met witte letters, op ooghoogte op elke deur. */
function zetBordje(plaats: Bouwplaats, v: number) {
  const beeld = plaats.borden.beeld('vluchtdeur', 384, 72, (stift) => {
    stift.fillStyle = '#0f7a43';
    stift.fillRect(0, 0, 384, 72);
    stift.fillStyle = '#ffffff';
    stift.textAlign = 'center';
    stift.textBaseline = 'middle';
    stift.font = `600 28px ${BORDLETTER}`;
    stift.fillText(TEKST, 192, 38, 364);
  });
  const y = GLASWAND.onder + 1.62;
  plaats.lak(doos([0.82, 0.18, 0.02], [v, y - 0.09, GLASWAND.u - 0.045], { kleur: '#0f7a43', ruw: 0.5 }));
  plaats.borden.hang('onder', beeld, [0.8, 0.15], { x: v, y, z: GLASWAND.u - 0.058, graden: 0 });
}

/** Donkere glazen wand met dubbele vluchtdeuren. Ze blijven dicht: hier is geen doorgang. */
export function bouwGlaswand(plaats: Bouwplaats) {
  const { u, van, tot, onder, boven, deur } = GLASWAND;
  const [breed, midden] = [tot - van, (van + tot) / 2];
  // Donker glas dooft wat erachter staat even veel, hoe licht het ook is; daarom rekent dit vlak niet met de lampen.
  const glas = new THREE.Mesh(
    new THREE.PlaneGeometry(breed, boven - onder),
    new THREE.MeshBasicMaterial({ color: '#0c1114', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }),
  );
  glas.position.set(midden, (onder + boven) / 2, u);
  glas.renderOrder = 3;
  plaats.los(glas);
  plaats.vlak('glas').wand([[van, u - 0.01], [tot, u - 0.01]], onder, boven);
  const staander = (v: number, hoog: number, dik = 0.07) => plaats.lak(doos([dik, hoog, 0.08], [v, onder, u], ZWART));
  for (const v of [van, tot]) staander(v, boven - onder, 0.1);
  for (const v of [0.4, -3.4]) staander(v, boven - onder);
  for (const [y, hoog] of [[onder, 0.12], [onder + deur, 0.08], [boven - 0.12, 0.12]] as const)
    plaats.lak(doos([breed, hoog, 0.08], [midden, y, u], ZWART));
  for (const v of VLUCHTDEUREN) {
    for (const kant of [-1, 0, 1]) staander(v + (kant * DEURBREED_M) / 2, deur, kant ? 0.06 : 0.1);
    for (const kant of [-1, 1]) {
      const x = v + (kant * DEURBREED_M) / 4;
      // Duwstang aan de kant waar je vandaan komt.
      plaats.lak(doos([DEURBREED_M / 2 - 0.16, 0.05, 0.05], [x, onder + 1.02, u - 0.08], STAAL));
      zetBordje(plaats, x);
    }
  }
  plaats.hindernis(rechthoek(van, u - 0.06, tot, u + 0.06), onder, boven);
}
