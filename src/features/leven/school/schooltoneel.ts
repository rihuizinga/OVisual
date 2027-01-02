import * as THREE from 'three';
import { maakStraatrij } from '@/lib/3d/fiets/parkeren/straatrij';
import { maakLicht } from '@/lib/3d/licht/licht';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakTekenaar } from '@/lib/3d/licht/tekenaar';
import { maakBomen } from '@/lib/3d/omgeving/spullen/bomen';
import { SNEEUW } from '@/lib/3d/omgeving/sneeuw';
import { laatLos, maakRenderer } from '@/lib/3d/omgeving/toneel';
import { ruimOp } from '@/lib/3d/school/bouwer';
import { zonnestand } from '@/lib/tijd/zon';
import { model } from './model';

const DELFT = { lat: 52.0067, lng: 4.3565 };

/** De school in beeld, met dezelfde zon, schaduwen, weerspiegeling en filmkleur als de rest van Delft. */
export function maakSchooltoneel(canvas: HTMLCanvasElement, techniek: boolean) {
  if (!canvas.getContext('webgl2', { antialias: false })) throw new Error('WebGL2');
  const renderer = maakRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(66, 1, 0.06, 9000);
  const groep = new THREE.Group();
  const { grenzen, bomen: plekken, fietsen: gestald } = model(groep, techniek);
  const nu = new Date();
  const bomen = maakBomen(plekken, nu.getMonth());
  const fietsen = maakStraatrij(gestald);
  scene.add(groep, bomen.groep, fietsen.groep);

  const licht = maakLicht(scene, renderer);
  // Het licht zet de sneeuw uit als het weer onbekend is; de stad hierachter houdt haar eigen stand.
  const sneeuw = SNEEUW.value;
  const sfeer = filmischeSfeer(zonnestand(nu.getTime(), DELFT), null);
  licht.zetHemel(sfeer);
  licht.zetLicht(sfeer, false);
  SNEEUW.value = sneeuw;

  const tekenaar = maakTekenaar({
    renderer, scene, camera, beweegt: () => false,
    vooraf() {
      camera.fov = camera.aspect < 0.8 ? 84 : 66;
      camera.updateProjectionMatrix();
      bomen.ververs(camera.position);
      fietsen.ververs(camera.position);
      licht.belicht(camera.position);
      licht.volgCamera(camera);
    },
  });
  return {
    camera, grenzen, vraagBeeld: tekenaar.vraagBeeld,
    opruimen() {
      tekenaar.opruimen();
      bomen.opruimen();
      fietsen.opruimen();
      ruimOp(groep);
      licht.opruimen();
      scene.clear();
      laatLos(renderer);
    },
  };
}
