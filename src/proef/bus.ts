import * as THREE from 'three';
import { bouwBus, maakBusvormen } from '@/lib/3d/bus/model/bouwBus';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';

const vraag = new URLSearchParams(location.search);
const getallen = (naam: string, anders: number[]) =>
  new THREE.Vector3(...((vraag.get(naam)?.split(',').map(Number) ?? anders) as [number, number, number]));

/** `/proef.html?stuk=bus`: de stadsbus los, met `van`, `naar`, `zon`, `deur` en `lamp`. */
export function toon(canvas: HTMLCanvasElement) {
  const toneel = maakToneel(canvas, { bijBeeld: () => undefined, beweegt: () => false });
  const steen = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7f7b75', roughness: 0.95 }),
  );
  steen.receiveShadow = true;
  toneel.scene.add(steen);
  const vormen = maakBusvormen();
  const bus = bouwBus(vormen);
  bus.zetOp({ x: 0, y: 0, z: 0, hoek: 0 });
  bus.toon({ lijn: '61', bestemming: 'Rijswijk', volgende: 'Bolwerk', stopt: true });
  toneel.scene.add(bus.groep);
  const sfeer = bepaalSfeer({ hoogte: Number(vraag.get('zon') ?? 35), azimut: 110 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.bediening.minDistance = 0.1;
  function kijk(van: THREE.Vector3, naar: THREE.Vector3) {
    toneel.belicht(naar);
    toneel.kijk(van, naar);
  }
  kijk(getallen('van', [6, 1.7, -4]), getallen('naar', [0, 1.4, 4]));
  Object.assign(window, { proef: { toneel, bus, vormen, sfeer, kijk, V: THREE.Vector3 } });
}
