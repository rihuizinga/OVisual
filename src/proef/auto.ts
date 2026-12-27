import * as THREE from 'three';
import { maakAutostof } from '@/lib/3d/auto/model/autostof';
import { vormAuto, vormWiel, WIEL_M } from '@/lib/3d/auto/model/bouwAuto';
import { MATEN } from '@/lib/3d/auto/model/maten';
import { wielplekken } from '@/lib/3d/auto/model/onderdelen';
import { voegSamen } from '@/lib/3d/station/basis/vormen';
import type { Autosoort } from '@/lib/3d/auto/typen';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';

const vraag = new URLSearchParams(location.search);
const KLEUREN = ['#8e1b1f', '#85898c', '#15171a', '#3f6d9b', '#e9eae8'];

/** `/proef.html?stuk=auto&fijn=2`: alle automodellen naast elkaar; `van` en `naar` zijn de camera. */
export function toon(canvas: HTMLCanvasElement) {
  const toneel = maakToneel(canvas, { bijBeeld: () => undefined, beweegt: () => false });
  const grond = new THREE.MeshStandardMaterial({ color: '#6d6a66', roughness: 0.95 });
  const weg = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), grond);
  weg.receiveShadow = true;
  toneel.scene.add(weg);
  const fijn = Number(vraag.get('fijn') ?? 2) as 0 | 1 | 2;
  const stof = maakAutostof({ value: 0 });
  const driehoeken = (Object.keys(MATEN) as Autosoort[]).map((soort, i) => {
    const maat = MATEN[soort];
    const wielen = fijn === 0 ? [] : wielplekken(maat).map(({ kant, plek: [x, y, z] }) =>
      vormWiel(fijn).rotateY(kant === 1 ? 0 : Math.PI).scale(1, maat.wiel / WIEL_M, maat.wiel / WIEL_M).translate(x, y, z - maat.lang / 2));
    const vorm = voegSamen([vormAuto(soort, fijn), ...wielen]);
    const reeks = new THREE.BatchedMesh(1, vorm.getAttribute('position').count, vorm.index!.count, stof);
    const id = reeks.addInstance(reeks.addGeometry(vorm));
    reeks.setMatrixAt(id, new THREE.Matrix4().makeTranslation((i - 2) * 2.9, 0, 0));
    reeks.setColorAt(id, new THREE.Color(KLEUREN[i]));
    reeks.castShadow = reeks.receiveShadow = true;
    toneel.scene.add(reeks);
    return [soort, vorm.index!.count / 3];
  });
  const sfeer = bepaalSfeer({ hoogte: Number(vraag.get('zon') ?? 35), azimut: 200 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.bediening.minDistance = 0.2;
  const punt = (naam: string, anders: string) =>
    new THREE.Vector3(...((vraag.get(naam) ?? anders).split(',').map(Number) as [number, number, number]));
  const naar = punt('naar', '0,0.7,0');
  toneel.belicht(naar);
  toneel.kijk(punt('van', '4,2.2,-9'), naar);
  Object.assign(window, { proef: { toneel, driehoeken } });
}
