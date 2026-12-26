import * as THREE from 'three';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { NAT, VLOER, vloermateriaal, type Vloersteen } from '@/lib/3d/materiaal';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { zonnestand } from '@/lib/zon';
import type { Weer } from '@/services/ov/types';

/**
 * /proef.html?stuk=vloer: alle vloeren naast elkaar, van 4 bij 4 meter. `uur=12`, `nat=0..1`, `soort=asfalt` voor één grote vloer,
 * `van=x,y,z&naar=x,y,z` in meters.
 */
const vraag = new URLSearchParams(location.search);
const MIDDEN = { lat: 52.0067, lng: 4.3564 };
const WEER: Weer = { omschrijving: '', neerslag: 'geen', sterkte: 0, temperatuur: 15, bewolking: 0.2, mist: false, wind: 3 };
const VAK = 4;
const PER_RIJ = 6;

const punt = (naam: string, anders: number[]) =>
  new THREE.Vector3().fromArray(vraag.get(naam)?.split(',').map(Number) ?? anders);

function maakVlakken(): THREE.Mesh[] {
  const soort = vraag.get('soort') as Vloersteen | null;
  if (soort) return [new THREE.Mesh(new THREE.PlaneGeometry(200, 200), vloermateriaal(soort, { buiten: true }))];
  return (Object.keys(VLOER) as Vloersteen[]).map((naam, i) => {
    const put = naam === 'putdeksel';
    const vlak = new THREE.PlaneGeometry(VAK - 0.1, VAK - 0.1);
    const uv = vlak.getAttribute('uv');
    if (put) for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 1.2 - 0.6, uv.getY(k) * 1.2 - 0.6);
    const deel = new THREE.Mesh(vlak, vloermateriaal(naam, { buiten: true, plek: put ? 'uv' : 'wereld' }));
    deel.position.set((i % PER_RIJ - (PER_RIJ - 1) / 2) * VAK, -Math.floor(i / PER_RIJ) * VAK, 0);
    return deel;
  });
}

export function toon(canvas: HTMLCanvasElement) {
  const toneel = maakToneel(canvas, { bijBeeld: () => {}, beweegt: () => false });
  const uur = Number(vraag.get('uur') ?? '15');
  const nat = Number(vraag.get('nat') ?? '0');
  NAT.value = nat;
  const weer: Weer = nat > 0 ? { ...WEER, neerslag: 'regen', sterkte: 0.5, bewolking: 1 } : WEER;
  const sfeer = bepaalSfeer(zonnestand(Date.UTC(2026, 5, 21, uur - 2), MIDDEN), weer);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  const groep = new THREE.Group().add(...maakVlakken());
  groep.children.forEach((deel) => (deel.receiveShadow = true));
  groep.rotateX(-Math.PI / 2);
  // Een lantaarn en een paaltje, om glans, relief en schaduw te kunnen beoordelen.
  const lamp = new THREE.PointLight('#ffd9a0', sfeer.lampen * 60, 25);
  lamp.position.set(2, 4, 2);
  const paal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1), new THREE.MeshStandardMaterial({ color: '#3a3d40' }));
  paal.position.set(1, 0.5, 1);
  paal.castShadow = true;
  toneel.scene.add(groep, lamp, paal);
  const doel = punt('naar', [0, 0, 4]);
  toneel.belicht(doel);
  toneel.kijk(punt('van', [0, 1.7, 5]), doel);
  Object.assign(window, { proef: { toneel, NAT } });
}
