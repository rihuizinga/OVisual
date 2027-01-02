import * as THREE from 'three';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { maakBiebBinnen } from '@/lib/3d/omgeving/bijzonder/campus/bieb';
import { HAL_Y, plek } from '@/lib/3d/omgeving/bijzonder/campus/bieb/plan';
import { maakToneel } from '@/lib/3d/omgeving/toneel';

/** /proef.html?stuk=bieb&van=u,hoog,v&naar=u,hoog,v: de hal van de TU-bibliotheek, in meters rond de kegel en boven de vloer. */
const vraag = new URLSearchParams(location.search);
const punt = (naam: string, anders: string) => {
  const [u, hoog, v] = (vraag.get(naam) ?? anders).split(',').map(Number) as [number, number, number];
  const [x, z] = plek(u, v);
  return new THREE.Vector3(x, HAL_Y + hoog, z);
};

export function toon(canvas: HTMLCanvasElement) {
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%' });
  const toneel = maakToneel(canvas, { bijBeeld: () => undefined, beweegt: () => false });
  const sfeer = bepaalSfeer({ hoogte: 35, azimut: 200 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  const binnen = maakBiebBinnen({ vrij: { value: 0 }, lampen: { value: 0 } }, { value: new THREE.Vector2() });
  toneel.scene.add(binnen.groep);
  const van = punt('van', '-14,1.6,8');
  while (binnen.ververs(van));
  toneel.camera.near = 0.06;
  toneel.kijk(van, punt('naar', '0,1.4,0'));
  Object.assign(window, { biebKlaar: (a: string, b: string) => {
    const lees = (tekst: string) => {
      const [u, hoog, v] = tekst.split(',').map(Number) as [number, number, number];
      const [x, z] = plek(u, v);
      return new THREE.Vector3(x, HAL_Y + hoog, z);
    };
    toneel.kijk(lees(a), lees(b));
    return toneel.renderer.info.render.triangles;
  } });
}
