import * as THREE from 'three';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { bouwScooter } from '@/lib/3d/scooter/vorm/bouwScooter';
import { maakFietsmateriaal } from '@/lib/3d/fiets/vorm/materiaal';
import { vormGeparkeerd } from '@/lib/3d/scooter/vorm/geparkeerd';

const vraag = new URLSearchParams(location.search);
const punt = (naam: string, anders: number[]) => new THREE.Vector3().fromArray(vraag.get(naam)?.split(',').map(Number) ?? anders);

/** `/proef.html?stuk=scooter`: beide merken naast elkaar. Verder `van`, `naar`, `zon`, `open=1` (koffer) en `ver=1` (de grovere vormen). */
export function toon(canvas: HTMLCanvasElement) {
  const toneel = maakToneel(canvas, { bijBeeld: () => undefined, beweegt: () => false });
  const tegels = new THREE.MeshStandardMaterial({ color: '#8f8a83', roughness: 0.95 });
  const steen = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), tegels);
  steen.receiveShadow = true;
  toneel.scene.add(steen);
  const sfeer = bepaalSfeer({ hoogte: Number(vraag.get('zon') ?? 35), azimut: 200 }, null);
  const scooters = (['felyx', 'check'] as const).map((merk, i) => {
    const scooter = bouwScooter(merk);
    scooter.zetStand({ x: 0, y: 0, z: i * 1.2, hoek: Math.PI / 2, snelheid: 0, helling: 0, stijging: 0, stuur: 0, trapper: 0, gereden: 0 });
    scooter.zetLicht(sfeer.lampen);
    if (vraag.has('open')) {
      scooter.koffer.zet(true, true);
      scooter.koffer.ververs(5);
    }
    toneel.scene.add(scooter.groep);
    return scooter;
  });
  if (vraag.has('ver')) {
    const { materiaal } = maakFietsmateriaal();
    ([1, 0] as const).forEach((fijn, i) => {
      const mesh = new THREE.Mesh(vormGeparkeerd('felyx', fijn), materiaal);
      mesh.position.set(0, 0, -(i + 1) * 1.2);
      mesh.rotation.y = -Math.PI / 2;
      toneel.scene.add(mesh);
    });
  }
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.bediening.minDistance = 0.2;
  const [van, naar] = [punt('van', [1.2, 1.3, 3.6]), punt('naar', [0, 0.6, 0.5])];
  toneel.belicht(naar);
  toneel.kijk(van, naar);
  Object.assign(window, { proef: { toneel, scooters } });
}
