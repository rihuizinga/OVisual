import * as THREE from 'three';
import { FIETSSOORTEN } from '@/lib/3d/fiets/vorm/soorten';
import { bouwFiets } from '@/lib/3d/fiets/vorm/bouwFiets';
import type { Fietstype } from '@/lib/3d/fiets/typen';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';

const vraag = new URLSearchParams(location.search);

/** `/proef.html?stuk=fiets&toon=soorten`: alle soorten fietsen op een rij. */
function toonSoorten(canvas: HTMLCanvasElement) {
  const toneel = maakToneel(canvas, { bijBeeld: () => undefined, beweegt: () => false });
  const tegels = new THREE.MeshStandardMaterial({ color: '#8f8a83', roughness: 0.95 });
  const steen = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), tegels);
  steen.receiveShadow = true;
  toneel.scene.add(steen);
  const fietsen = (Object.keys(FIETSSOORTEN) as Fietstype[]).map((type, i) => {
    const fiets = bouwFiets(type, { kleur: FIETSSOORTEN[type].kleuren[i % 3] });
    fiets.zetStand({ x: 0, y: 0, z: i * 1.1, hoek: Math.PI / 2, snelheid: 0, helling: 0, stijging: 0, stuur: 0, trapper: 1, gereden: 0 });
    if (i % 2 === 0) fiets.parkeer(true);
    toneel.scene.add(fiets.groep);
    return fiets;
  });
  const sfeer = bepaalSfeer({ hoogte: Number(vraag.get('zon') ?? 35), azimut: 200 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  fietsen.forEach((fiets) => fiets.zetLicht(sfeer.lampen));
  toneel.bediening.minDistance = 0.2;
  const kijk = (van: number[], naar: number[]) => {
    toneel.belicht(new THREE.Vector3(...(naar as [number, number, number])));
    toneel.kijk(new THREE.Vector3(...(van as [number, number, number])), new THREE.Vector3(...(naar as [number, number, number])));
  };
  kijk(vraag.get('van')?.split(',').map(Number) ?? [0, 1, 2.6], vraag.get('naar')?.split(',').map(Number) ?? [0, 0.55, 0]);
  Object.assign(window, { proef: { toneel, fietsen, kijk } });
}

/** `toon=soorten`, `toon=stalling` of `toon=rijden` (de gewone stand: rondfietsen door Delft). */
export async function toon(canvas: HTMLCanvasElement) {
  if (vraag.get('toon') === 'soorten') return toonSoorten(canvas);
  if (vraag.get('toon') === 'stalling') {
    const { toonStalling } = await import('@/lib/3d/fiets/proef/stalling');
    return toonStalling(canvas);
  }
  const { toonRijden } = await import('@/lib/3d/fiets/proef/rijden');
  toonRijden(canvas);
}
