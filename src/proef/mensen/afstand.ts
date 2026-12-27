import * as THREE from 'three';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { conducteurVan } from '@/lib/3d/personage/conducteur';
import { maakPersonages } from '@/lib/3d/personage/personages';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';

const AANTAL = 5;

/**
 * Dezelfde mensen op `?ver=` meter, getekend zoals op `?als=` meter: zo zie je naast elkaar wat een wissel van vorm doet.
 * Met `?zuinig` als bijfiguur, met `?stel=` andere mensen, met `?conducteur` conducteurs.
 */
export function toon(canvas: HTMLCanvasElement) {
  const vraag = new URLSearchParams(location.search);
  const getal = (naam: string, anders: number) => Number(vraag.get(naam) ?? anders);
  const [ver, als] = [getal('ver', 10), getal('als', getal('ver', 10))];
  const toeval = maakToeval(getal('stel', 3));
  const wie = (_: unknown, i: number) => (vraag.has('conducteur') ? conducteurVan(i) : willekeurigUiterlijk(toeval));
  const figuren = maakPersonages(Array.from({ length: AANTAL }, wie), { zuinig: vraag.has('zuinig') });
  const toneel = maakToneel(canvas, { beweegt: () => true, bijBeeld: () => {} });
  const vloer = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8f8b84' }),
  );
  vloer.receiveShadow = true;
  toneel.scene.add(vloer, figuren.groep);
  const sfeer = filmischeSfeer({ hoogte: 30, azimut: 215 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.belicht(new THREE.Vector3());
  toneel.kijk(new THREE.Vector3(0, 1.7, ver), new THREE.Vector3(0, 1, 0));
  for (let k = 0; k < 20; k++) {
    for (let i = 0; i < AANTAL; i++) {
      const loopt = i % 2 === 0;
      const hoek = [Math.PI, 0.6, Math.PI / 2, Math.PI - 0.5, 0][i]!;
      figuren.zet(i, { x: (i - 2) * 0.95, y: 0, z: 0, hoek, gebaar: loopt ? 'lopen' : 'wachten', snelheid: loopt ? 1.2 : 0 }, 0.05);
    }
  }
  figuren.klaar({ x: 0, y: 0, z: als });
}
