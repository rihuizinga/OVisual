import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../spoor/spoorpad';
import { maakVorm } from '../spoor/vlakken';
import { STRAAL_M } from '../spoor/wereld';
import { laadLuchtfoto } from './luchtfoto';
import { metSneeuw } from './sneeuw';

const DIEPTE_ONDER_STRAAT = -1.25;
const vierkant = (r: number): Punt[] => [[-r, -r], [r, -r], [r, r], [-r, r]];

/** Grond uit de luchtfoto, met openingen waar trappen naar beneden gaan. */
export function maakGrond(plek: Coordinaat, gaten: Punt[][], vraagBeeld: () => void) {
  const foto = laadLuchtfoto(plek, STRAAL_M, vraagBeeld);
  const vorm = new THREE.ShapeGeometry(maakVorm(vierkant(STRAAL_M), gaten));
  const [punt, uv] = [vorm.getAttribute('position'), vorm.getAttribute('uv')];
  for (let i = 0; i < punt.count; i++) uv.setXY(i, punt.getX(i) / (STRAAL_M * 2) + 0.5, punt.getY(i) / (STRAAL_M * 2) + 0.5);
  const binnen = new THREE.Mesh(vorm, metSneeuw(new THREE.MeshStandardMaterial({ map: foto, roughness: 0.85 })));
  const buiten = new THREE.Mesh(
    new THREE.ShapeGeometry(maakVorm(vierkant(3000), [vierkant(STRAAL_M - 1)])),
    metSneeuw(new THREE.MeshStandardMaterial({ color: '#4d4a48', roughness: 1 })),
  );
  buiten.position.y = -0.3;
  binnen.receiveShadow = true;
  const groep = new THREE.Group().add(binnen, buiten);
  groep.children.forEach((deel) => deel.rotateX(-Math.PI / 2));
  return {
    groep,
    foto,
    /** Liggen er echte straten op, dan zakt de foto tot onder het grachtwater; je ziet hem alleen nog door een gat in de kaart. */
    zetOnderStraat(aan: boolean) {
      binnen.position.y = aan ? DIEPTE_ONDER_STRAAT : 0;
    },
    opruimen: () => foto.dispose(),
  };
}
