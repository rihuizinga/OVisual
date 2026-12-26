import * as THREE from 'three';
import { maakBord } from '@/lib/3d/spoor/materialen';
import { PERRON_Y, VERDIEPING_M, type Projectie } from '@/lib/3d/spoor/wereld';
import { PIJL } from '@/lib/looptekst';
import type { Looproute } from '@/services/ov/types';

export interface Wandeling {
  groep: THREE.Group;
  punten: THREE.Vector3[];
}

/** Looproute als lijn met pijlen op de vloer en borden naar het spoor bij elke trap. */
export function bouwLooproute({ stappen }: Looproute, naar: Projectie, spoor: string): Wandeling {
  const groep = new THREE.Group();
  const begane = stappen[0]!.punten[0]!.niveau;
  const plek = ({ lat, lng, niveau }: Looproute['stappen'][number]['punten'][number]) => {
    const [x, z] = naar([lat, lng]);
    return new THREE.Vector3(x, PERRON_Y + 0.12 + (niveau - begane) * VERDIEPING_M, z);
  };
  const punten = stappen
    .flatMap((stap) => stap.punten.map(plek))
    .filter((punt, i, alle) => i === 0 || punt.distanceTo(alle[i - 1]!) > 0.05);
  const lijn = new THREE.CurvePath<THREE.Vector3>();
  punten.slice(1).forEach((punt, i) => lijn.add(new THREE.LineCurve3(punten[i]!, punt)));
  const buis = new THREE.TubeGeometry(lijn, Math.max(20, punten.length * 8), 0.32, 6);
  // Ook door muren en vloeren heen zichtbaar, maar daar zachter.
  const vol = new THREE.MeshBasicMaterial({ color: '#ff2d87', toneMapped: false });
  const zacht = new THREE.MeshBasicMaterial({ color: '#ff2d87', transparent: true, opacity: 0.8, depthTest: false, toneMapped: false });
  const schim = new THREE.Mesh(buis, zacht);
  schim.renderOrder = 8;
  groep.add(new THREE.Mesh(buis, vol), schim);

  const pijl = new THREE.ConeGeometry(0.95, 2.2, 4);
  pijl.rotateX(Math.PI / 2);
  const lengte = lijn.getLength();
  for (let langs = 5; langs < lengte - 2; langs += 9) {
    const wijzer = new THREE.Mesh(pijl, zacht);
    wijzer.position.copy(lijn.getPointAt(langs / lengte));
    wijzer.lookAt(wijzer.position.clone().add(lijn.getTangentAt(langs / lengte)));
    wijzer.renderOrder = 9;
    groep.add(wijzer);
  }
  for (const stap of stappen) {
    if (!stap.richting) continue;
    const bord = maakBord(`${PIJL[stap.richting]} Spoor ${spoor}`, 'route');
    bord.position.copy(plek(stap.punten[0]!)).y += 3.4;
    groep.add(bord);
  }
  return { groep, punten };
}
