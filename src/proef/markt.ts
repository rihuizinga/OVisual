import * as THREE from 'three';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { maakMarkt } from '@/lib/3d/omgeving/bijzonder/markt';
import { maakKerstverlichting } from '@/lib/3d/omgeving/kerst';
import { SNEEUW } from '@/lib/3d/omgeving/sneeuw';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { zonnestand } from '@/lib/tijd/zon';
import type { Weer } from '@/services/ov/types';

/**
 * /proef.html?stuk=markt: het stadhuis, de Nieuwe Kerk en de terrassen, zonder internet nodig. Midden op de Markt is 0, 0.
 * `van=x,y,z&naar=x,y,z` in meters (x oost, z zuid), `uur=14` op 21 juni, `sneeuw=ja`, `regen=ja`, `wolken=ja`,
 * `dag=2026-07-01` voor de terrassen van die dag.
 */
const MIDDEN = { lat: 52.0117, lng: 4.3594 };
const vraag = new URLSearchParams(location.search);
const punt = (naam: string, anders: number[]) => new THREE.Vector3().fromArray(vraag.get(naam)?.split(',').map(Number) ?? anders);

export function toon(canvas: HTMLCanvasElement) {
  const lampen = { value: 0 };
  const markt = maakMarkt({ lampen, vrij: { value: 0 } });
  let ververs = () => {};
  const toneel = maakToneel(canvas, { bijBeeld: () => ververs(), beweegt: () => false });
  const grond = new THREE.Mesh(new THREE.CircleGeometry(400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#6f6a60' }));
  grond.receiveShadow = true;
  const kerst = maakKerstverlichting({ lampen }, new Date(vraag.get('dag') ?? Date.now())).verplaats(MIDDEN);
  toneel.scene.add(grond, markt.verplaats(MIDDEN)!, ...(kerst ? [kerst] : []));
  const dag = vraag.get('dag');
  ververs = () => {
    if (markt.ververs(toneel.camera.position, dag ? Date.parse(`${dag}T12:00:00Z`) : undefined)) toneel.vraagBeeld();
  };
  const uur = Number(vraag.get('uur') ?? 14);
  const nat = vraag.has('regen');
  const weer: Weer = {
    omschrijving: '', neerslag: nat ? 'regen' : 'geen', sterkte: nat ? 0.6 : 0, temperatuur: 15,
    bewolking: vraag.has('wolken') ? 1 : 0.2, mist: false, wind: 3,
  };
  const sfeer = bepaalSfeer(zonnestand(Date.UTC(2026, 5, 21, uur - 2), MIDDEN), weer);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  lampen.value = sfeer.lampen;
  SNEEUW.value = vraag.has('sneeuw') ? 1 : 0;
  const kijk = (van: number[], naar: number[]) => {
    toneel.belicht(new THREE.Vector3().fromArray(naar));
    toneel.kijk(new THREE.Vector3().fromArray(van), new THREE.Vector3().fromArray(naar));
  };
  kijk(punt('van', [-8, 1.7, -6]).toArray(), punt('naar', [-54, 12, 20]).toArray());
  Object.assign(window, { proef: { toneel, markt, kijk } });
}
