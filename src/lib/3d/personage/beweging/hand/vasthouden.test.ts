import * as THREE from 'three';
import { expect, test } from 'vitest';
import { BOT, BOVENARM, ONDERARM, plekOpArm } from '../../vorm/skelet';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';
import { neemVast, zetInHand } from './vasthouden';

const SEC = 1 / 60;
const uit = new Float32Array(600);
const drager = { schaal: 0.9, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
const blok = (b: number, h: number, d: number) => new THREE.Mesh(new THREE.BoxGeometry(b, h, d));

function draag(ding: THREE.Object3D, houding: Partial<Personagehouding> = {}, tel = 60) {
  const groep = new THREE.Group();
  const beweger = maakBeweger(0.3);
  const vast = neemVast(ding, groep);
  beweger.draag(vast.wijze, vast.vingers);
  const h: Personagehouding = { x: 4, y: 1, z: -2, hoek: 0.7, gebaar: 'staan', snelheid: 0, ...houding };
  for (let i = 0; i < tel; i++) {
    beweger.beweeg(h, SEC, drager, uit, 0);
    zetInHand(vast, false, h.hoek, drager.schaal, SEC);
  }
  const palm = new THREE.Vector3(...plekVan(BOT.handR, ...plekOpArm(BOVENARM + ONDERARM + 0.08)));
  return { vast, palm, omhoog: new THREE.Vector3(0, 1, 0).applyQuaternion(ding.quaternion) };
}

test('een blikje ligt in de handpalm, staat bijna rechtop en krimpt niet mee met de persoon', () => {
  const blikje = blok(0.066, 0.115, 0.066);
  const { palm, omhoog } = draag(blikje);
  expect(blikje.position.distanceTo(palm)).toBeLessThan(0.06);
  expect(omhoog.y).toBeGreaterThan(0.9);
  expect(blikje.scale.x).toBe(1);
});

test('een tas hangt recht naar beneden aan de hand, ook tijdens het lopen', () => {
  const tas = blok(0.34, 0.4, 0.12);
  const { vast, palm, omhoog } = draag(tas, { gebaar: 'lopen', snelheid: 1.4 });
  expect(vast.wijze).toBe('hangt');
  expect(omhoog.y).toBeCloseTo(1, 5);
  expect(palm.y - tas.position.y).toBeCloseTo(0.185, 1);
});

test('iets van de plank glijdt naar de hand zonder te verspringen', () => {
  const plank = new THREE.Group();
  const flesje = blok(0.06, 0.2, 0.06);
  plank.add(flesje);
  plank.position.set(4.3, 2, -2.3);
  const { palm } = draag(flesje, {}, 1);
  expect(flesje.position.distanceTo(plank.position)).toBeLessThan(0.05);
  expect(palm.distanceTo(plank.position)).toBeGreaterThan(0.1);
});

test('een bakje salade staat rechtop op de open hand', () => {
  const { vast, omhoog, palm } = draag(blok(0.15, 0.072, 0.15));
  expect(vast.wijze).toBe('schaal');
  expect(omhoog.y).toBeGreaterThan(0.85);
  expect(vast.ding.position.y).toBeGreaterThan(palm.y);
});

test('iets breeds steekt van de hand af: de vingers gaan om de smalle kant', () => {
  for (const [b, h, d] of [[0.15, 0.2, 0.06], [0.082, 0.135, 0.135], [0.3, 0.4, 0.014]] as const) {
    const { vast } = draag(blok(b, h, d));
    expect(vast.wijze).toBe('vast');
    expect(vast.greep.diep).toBeCloseTo(Math.max(b, d) / 2, 5);
  }
});
