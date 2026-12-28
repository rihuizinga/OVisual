import * as THREE from 'three';
import { magBewegen } from '@/lib/beweging';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel, type Toneel } from '@/lib/3d/omgeving/toneel';
import { zetErvoor } from '@/lib/3d/personage/ervoor';
import { maakPersonages } from '@/lib/3d/personage/personages';
import type { Uiterlijk } from '@/lib/3d/personage/uiterlijk';
import { zetKijk } from '@/lib/3d/personage/zicht/kijk';

/** Schuin van voren is een gezicht het best te zien. */
const SCHUIN = Math.PI - 0.4;
const MIDDEN = { x: 0, y: 0, z: 0 };
const BLIJ_SEC = 1.6;
const HALVE_HOEK = THREE.MathUtils.degToRad(25);

function richtIn(toneel: Toneel) {
  const vloer = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#a39d92', roughness: 0.95 }),
  );
  vloer.receiveShadow = true;
  toneel.scene.add(vloer);
  const sfeer = filmischeSfeer({ hoogte: 24, azimut: 215 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.belicht(new THREE.Vector3());
  toneel.zetOndergronds(true);
  // Draaien doen we zelf; omhoog en omlaag vegen blijft gewoon scrollen.
  toneel.bediening.enabled = false;
  toneel.renderer.domElement.style.touchAction = 'pan-y';
  toneel.camera.near = 0.1;
  toneel.camera.updateProjectionMatrix();
}

/** Waar de camera staat om je helemaal, of alleen je hoofd en schouders, te zien. */
function camerastand({ lijf: { lengte }, accessoires }: Uiterlijk, dichtbij: boolean, verhouding: number) {
  // Half meegroeien: zo past iedereen in beeld en blijft een lang iemand ook lang.
  const hoog = dichtbij ? 0.6 : 1.3 + lengte * 0.45;
  const beeld = Math.max(hoog, (dichtbij ? 0.5 : 1.15) / verhouding);
  const boven = accessoires.hoed.soort === 'geen' ? 0.06 : 0.14;
  return {
    afstand: beeld / 2 / Math.tan(HALVE_HOEK) + (dichtbij ? 0.1 : 0.25),
    hoogte: dichtbij ? lengte + boven - beeld / 2 : hoog / 2 - 0.12,
  };
}

/** Je personage in het klein, dat ademt, om zich heen kijkt en blij is met iets nieuws. */
export function maakVoorbeeld(canvas: HTMLCanvasElement, begin: Uiterlijk) {
  const figuur = maakPersonages([begin]);
  let [draagt, hoek, dichtbij, blij] = [begin, SCHUIN, false, 0];
  let vorige = performance.now();
  const nu = { afstand: 3, hoogte: 1 };

  const zet = (sec: number) => {
    blij = Math.max(0, blij - sec);
    figuur.zet(0, { x: 0, y: 0, z: 0, hoek, snelheid: 0, gebaar: 'staan', gezicht: blij > 0 ? 'blij' : 'neutraal' }, sec);
  };
  const richtCamera = (deel: number) => {
    const doel = camerastand(draagt, dichtbij, toneel.camera.aspect);
    nu.afstand += (doel.afstand - nu.afstand) * deel;
    nu.hoogte += (doel.hoogte - nu.hoogte) * deel;
    toneel.camera.position.set(0, nu.hoogte + nu.afstand * 0.06, nu.afstand);
    toneel.camera.lookAt(0, nu.hoogte, 0);
  };
  const toneel = maakToneel(canvas, {
    beweegt: magBewegen,
    bijBeeld() {
      const tijd = performance.now();
      const sec = Math.min(0.1, (tijd - vorige) / 1000);
      vorige = tijd;
      const beweegt = magBewegen();
      // De wereld hierachter staat stil, maar haar camera geldt nog: daarvoor ben je buiten beeld of sta je in de weg.
      zetKijk(null);
      zetErvoor(null, MIDDEN);
      zet(beweegt ? sec : 1);
      richtCamera(beweegt ? 1 - Math.exp(-sec * 7) : 1);
      figuur.klaar(toneel.camera.position);
    },
  });
  richtIn(toneel);
  toneel.scene.add(figuur.groep);

  return {
    kleed(uiterlijk: Uiterlijk) {
      figuur.zetUiterlijk(0, uiterlijk);
      draagt = uiterlijk;
      blij = BLIJ_SEC;
      toneel.vraagBeeld();
    },
    kijkNaar(gezicht: boolean) {
      dichtbij = gezicht;
      toneel.vraagBeeld();
    },
    draai(radialen: number) {
      hoek += radialen;
      toneel.vraagBeeld();
    },
    opruimen() {
      figuur.opruimen();
      toneel.opruimen();
    },
  };
}
