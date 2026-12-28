import * as THREE from 'three';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { doos } from '../../basis/vormen';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import type { Deurwerk } from '../../bewegend/deuren';
import { STAAL, WIT, ZWART } from '../../onderdelen/verven';
import { bouwDraaideur } from '../ingang/draaideur/bouw';
import { BEUGELS, GLASWAND, RUITEN, SCHUIFDEUR, STALLINGDEUREN, VLUCHTDEUREN } from './plan';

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

/** Wit blad achter het glas, zoals de mededelingen tussen de draaideuren. */
const zetBlad = (plaats: Bouwplaats, v: number) =>
  plaats.lak(doos([0.36, 0.5, 0.01], [v, GLASWAND.onder + 1.35, GLASWAND.u - 0.03], WIT));

/** Donker glas dooft wat erachter staat even veel, hoe licht het ook is; daarom rekent dit vlak niet met de lampen. */
function zetRuit(plaats: Bouwplaats, van: number, tot: number) {
  const { u, onder, deur } = GLASWAND;
  const glas = new THREE.Mesh(
    new THREE.PlaneGeometry(tot - van, deur),
    new THREE.MeshBasicMaterial({ color: '#0c1114', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
  );
  glas.position.set((van + tot) / 2, onder + deur / 2, u);
  glas.renderOrder = 3;
  plaats.los(glas);
  plaats.vlak('glas').wand([[van, u - 0.01], [tot, u - 0.01]], onder, onder + deur);
  plaats.lak(doos([tot - van, 0.12, 0.08], [(van + tot) / 2, onder, u], ZWART));
  plaats.hindernis(rechthoek(van, u - 0.06, tot, u + 0.06), onder, GLASWAND.boven);
}

/** Beugel op kniehoogte langs de zijkant van een draaideur. */
function zetBeugel(plaats: Bouwplaats, v: number) {
  const { onder, u } = GLASWAND;
  const [van, tot] = [u + 0.25, u + 1.9];
  for (const plek of [van, tot]) plaats.lak(doos([0.05, 0.6, 0.05], [v, onder, plek], STAAL));
  plaats.lak(doos([0.05, 0.05, tot - van], [v, onder + 0.55, (van + tot) / 2], STAAL));
  plaats.hindernis(rechthoek(v - 0.03, van, v + 0.03, tot), onder, onder + 0.6);
}

/** Glazen wand met twee draaideuren naar de stalling en dubbele vluchtdeuren aan de buitenkanten; die blijven dicht. */
export function bouwGlaswand(plaats: Bouwplaats, deurwerk: Deurwerk) {
  const { u, van, tot, onder, boven, deur } = GLASWAND;
  const staander = (v: number, dik = 0.07) => plaats.lak(doos([dik, deur, 0.08], [v, onder, u], ZWART));
  for (const [links, rechts] of RUITEN) {
    zetRuit(plaats, links, rechts);
    for (const v of [links, rechts]) staander(v, 0.1);
  }
  // Boven de deuren een donkere regel en daarboven geborsteld staal.
  plaats.lak(doos([tot - van, 0.1, 0.1], [(van + tot) / 2, onder + deur, u], ZWART));
  plaats.lak(doos([tot - van, boven - onder - deur - 0.1, 0.05], [(van + tot) / 2, onder + deur + 0.1, u], STAAL));
  for (const v of [-0.36, 0.36]) {
    staander(v * 2, 0.05);
    zetBlad(plaats, v * 0.6);
  }
  for (const v of VLUCHTDEUREN.map((midden) => midden + Math.sign(midden) * 1.2)) zetBlad(plaats, v);
  for (const v of VLUCHTDEUREN) {
    for (const kant of [-1, 0, 1]) staander(v + (kant * DEURBREED_M) / 2, kant ? 0.06 : 0.1);
    for (const kant of [-1, 1]) {
      const x = v + (kant * DEURBREED_M) / 4;
      // Duwstang aan de kant waar je vandaan komt.
      plaats.lak(doos([DEURBREED_M / 2 - 0.16, 0.05, 0.05], [x, onder + 1.02, u - 0.08], STAAL));
      zetBordje(plaats, x);
    }
  }
  for (const draaideur of STALLINGDEUREN) bouwDraaideur(plaats, draaideur, deurwerk);
  for (const v of BEUGELS) zetBeugel(plaats, v);
  const { v, breed } = SCHUIFDEUR;
  for (const kant of [-1, 1] as const) {
    deurwerk.voeg('onder', { v, y: onder, u: u + 0.05, maat: [breed / 2, deur - 0.02], graden: 0, soort: 'schuif', kant, bereik: 2.2 });
  }
}
