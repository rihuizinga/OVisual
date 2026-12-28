import * as THREE from 'three';
import { bouwBoot, maakBootvormen } from '@/lib/3d/boot';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';

const vraag = new URLSearchParams(location.search);
const punt = (naam: string, anders: string) =>
  new THREE.Vector3(...((vraag.get(naam) ?? anders).split(',').map(Number) as [number, number, number]));

/** `/proef.html?stuk=boot`: de Hugo de Groot op groen water; `van` en `naar` zijn de camera, `zon` de hoogte van de zon. */
export function toon(canvas: HTMLCanvasElement) {
  const toneel = maakToneel(canvas, { bijBeeld: () => undefined, beweegt: () => false });
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5f7433', roughness: 0.8 }),
  );
  water.receiveShadow = true;
  const vormen = maakBootvormen();
  const boot = bouwBoot(vormen);
  toneel.scene.add(water, boot.groep);
  const sfeer = bepaalSfeer({ hoogte: Number(vraag.get('zon') ?? 40), azimut: 130 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.bediening.minDistance = 0.1;
  const kijk = (van: THREE.Vector3, naar: THREE.Vector3) => {
    toneel.belicht(naar);
    toneel.kijk(van, naar);
  };
  kijk(punt('van', '6,3,-9'), punt('naar', '0,0.8,-1'));
  Object.assign(window, { proef: { toneel, boot, vormen, kijk, V: THREE.Vector3 } });
}
