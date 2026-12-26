import * as THREE from 'three';
import { expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { liftBij } from '../navigatie';
import { ligtIn } from '../spoor/wereld';
import kaart from '../station/delft/testkaart.json';
import { STIL } from './bediening';
import { LIFT_FOV, maakLiftcamera, maakLiftzoeker } from './liftcamera';
import { bouwStationsplaats } from './plaats/stationsplaats';
import { maakPoortgang } from './gebruik/poortgang';
import { maakSpeler } from './speler';

const plattegrond = kaart as unknown as Plattegrond;
const { wereld, navigatie, begin } = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
const STAP_S = 0.05;
/** Een smalle telefoon. */
const oog = new THREE.PerspectiveCamera(LIFT_FOV, 390 / 844, 0.08, 100);

const inBeeld = (x: number, y: number, z: number) => {
  const punt = new THREE.Vector3(x, y, z).project(oog);
  return punt.z < 1 && Math.abs(punt.x) < 1 && Math.abs(punt.y) < 1;
};

test('de hele rit blijft de camera in de cabine en zie je je eigen hoofd', () => {
  const [zoek, camera, speler] = [maakLiftzoeker(navigatie), maakLiftcamera(), maakSpeler(begin)];
  const doel = wereld.plekken.find(({ soort, vloer }) => soort === 'wachtplek' && vloer?.startsWith('perron'))!;
  const wensen = { zonderTrappen: true, metKaart: true };
  const { poorten, magStap } = maakPoortgang({ station: wereld, speler, bijBericht: () => {} });
  speler.volg(navigatie.route(begin, doel, wensen)!, wensen);
  let [beelden, buiten, sprong, sinds] = [0, 0, 0, 0];
  /** Hoeveel seconden na het instappen je hoofd buiten beeld viel. */
  const mist: number[] = [];
  const vorige = new THREE.Vector3();
  for (let t = 0; t < 400 && speler.onderweg(); t += STAP_S) {
    const ik = speler.ververs(STAP_S, STIL, 0, 5, {
      navigatie, liften: wereld.liften, landing: () => null, zweefhoogte: 45, poorten, magStap,
    });
    wereld.ververs(STAP_S, ik);
    const vlak = zoek(ik);
    if (!vlak) {
      camera.vergeet();
      sinds = 0;
      continue;
    }
    camera.ververs(STAP_S, ik, ik.hoek, vlak);
    if (sinds > 0) sprong = Math.max(sprong, Math.hypot(camera.plek.x - vorige.x, camera.plek.z - vorige.z));
    vorige.copy(camera.plek);
    beelden++;
    sinds += STAP_S;
    oog.position.copy(camera.plek);
    oog.quaternion.copy(camera.draai);
    oog.updateMatrixWorld();
    if (!ligtIn([camera.plek.x, camera.plek.z], vlak)) buiten++;
    if (!inBeeld(ik.x, ik.y + 1.6, ik.z)) mist.push(sinds);
  }
  expect(speler.onderweg()).toBe(false);
  expect(beelden).toBeGreaterThan(100);
  expect(buiten).toBe(0);
  // Alleen heel even: als je instapt, en als de camera vlak langs je naar een andere hoek schuift.
  expect(mist.length * STAP_S).toBeLessThan(0.3);
  expect(sprong).toBeLessThan(0.35);
});

test('halverwege twee verdiepingen weet je nog dat je in de lift staat, en ernaast niet', () => {
  const zoek = maakLiftzoeker(navigatie);
  const lift = wereld.liften[0]!;
  const hier = { x: lift.x, y: lift.niveaus[0]!, z: lift.z };
  expect(liftBij(navigatie, wereld.liften, hier)).not.toBeNull();
  expect(zoek({ ...hier, y: hier.y - 2 })).toBeNull();
  expect(zoek(hier)).not.toBeNull();
  expect(zoek({ ...hier, y: hier.y - 2 })).not.toBeNull();
  expect(zoek({ ...hier, x: hier.x + 6, y: hier.y - 2 })).toBeNull();
});
