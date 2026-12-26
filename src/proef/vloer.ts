import * as THREE from 'three';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { NAT, VLOER, vloermateriaal, type Vloersteen } from '@/lib/3d/materiaal';
import { SNEEUW } from '@/lib/3d/omgeving/sneeuw';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { zonnestand } from '@/lib/tijd/zon';
import type { Weer } from '@/services/ov/types';

/**
 * /proef.html?stuk=vloer: alle vloeren naast elkaar, van 4 bij 4 meter. `uur=12`, `nat=0..1`, `wit=0..1`, `soort=asfalt` voor één
 * grote vloer, `van=x,y,z&naar=x,y,z` in meters. Zonder opnieuw te laden: `proef.zet({ soort, uur, nat, wit })`.
 */
const vraag = new URLSearchParams(location.search);
const MIDDEN = { lat: 52.0067, lng: 4.3564 };
const WEER: Weer = { omschrijving: '', neerslag: 'geen', sterkte: 0, temperatuur: 15, bewolking: 0.2, mist: false, wind: 3 };
const VAK = 4;
const PER_RIJ = 6;

const punt = (naam: string, anders: number[]) =>
  new THREE.Vector3().fromArray(vraag.get(naam)?.split(',').map(Number) ?? anders);

function maakVlakken(soort: Vloersteen | null): THREE.Mesh[] {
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

interface Stand {
  soort: Vloersteen | null;
  uur: number;
  nat: number;
  wit: number;
}

function maakDecor() {
  // Een lantaarn, een paaltje en een kist, om glans, relief en schaduw te kunnen beoordelen.
  const lamp = new THREE.PointLight('#ffd9a0', 0, 25);
  lamp.position.set(2, 4, 2);
  const grijs = new THREE.MeshStandardMaterial({ color: '#3a3d40' });
  const paal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1), grijs);
  paal.position.set(1, 0.5, 1);
  const kist = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), grijs);
  kist.position.set(-1.6, 0.4, 0.6);
  paal.castShadow = kist.castShadow = true;
  return { lamp, delen: [lamp, paal, kist] };
}

export function toon(canvas: HTMLCanvasElement) {
  const toneel = maakToneel(canvas, { bijBeeld: () => {}, beweegt: () => false });
  // Anders duwt de bediening de camera omhoog zodra je naar boven kijkt, en is ooghoogte geen ooghoogte meer.
  toneel.bediening.maxPolarAngle = Math.PI;
  const { lamp, delen } = maakDecor();
  const groep = new THREE.Group();
  groep.rotateX(-Math.PI / 2);
  toneel.scene.add(groep, ...delen);
  const zet = ({ soort, uur, nat, wit }: Stand) => {
    const neerslag = wit > 0 ? 'sneeuw' : nat > 0 ? 'regen' : 'geen';
    const weer: Weer = neerslag === 'geen' ? WEER : { ...WEER, neerslag, sterkte: 0.5, bewolking: 1 };
    const sfeer = bepaalSfeer(zonnestand(Date.UTC(2026, 5, 21, uur - 2), MIDDEN), weer);
    toneel.zetHemel(sfeer);
    toneel.zetLicht(sfeer, false);
    NAT.value = nat;
    SNEEUW.value = wit;
    lamp.intensity = sfeer.lampen * 60;
    groep.clear();
    groep.add(...maakVlakken(soort));
    groep.children.forEach((deel) => (deel.receiveShadow = true));
    toneel.belicht(toneel.bediening.target);
    toneel.vraagBeeld();
  };
  const getal = (naam: string, anders: number) => Number(vraag.get(naam) ?? anders);
  zet({ soort: vraag.get('soort') as Vloersteen | null, uur: getal('uur', 15), nat: getal('nat', 0), wit: getal('wit', 0) });
  const doel = punt('naar', [0, 0, 4]);
  const kijk = (van: number[], naar: number[]) => toneel.kijk(new THREE.Vector3().fromArray(van), new THREE.Vector3().fromArray(naar));
  toneel.belicht(doel);
  toneel.kijk(punt('van', [0, 1.7, 5]), doel);
  Object.assign(window, { proef: { toneel, NAT, zet, kijk } });
}
