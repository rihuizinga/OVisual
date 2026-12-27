import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../spoor/spoorpad';
import { maakVorm } from '../spoor/vlakken';
import { STRAAL_M } from '../spoor/wereld';
import { laadLuchtfoto } from './luchtfoto';
import { laatGolven } from './straat/hoogte/golfvorm';
import { metSneeuw } from './sneeuw';

/** Net onder de rijbaan, zodat de foto aan de rand van de echte straten nergens doorheen steekt. */
const DIEPTE_ONDER_STRAAT = -0.09;
const vierkant = (r: number): Punt[] => [[-r, -r], [r, -r], [r, r], [-r, r]];

/** Grond uit de luchtfoto, met openingen waar trappen naar beneden gaan. */
export function maakGrond(plek: Coordinaat, gaten: Punt[][], vraagBeeld: () => void) {
  const foto = laadLuchtfoto(plek, STRAAL_M, vraagBeeld);
  const plat = new THREE.ShapeGeometry(maakVorm(vierkant(STRAAL_M), gaten));
  const [punt, uv] = [plat.getAttribute('position'), plat.getAttribute('uv')];
  for (let i = 0; i < punt.count; i++) uv.setXY(i, punt.getX(i) / (STRAAL_M * 2) + 0.5, punt.getY(i) / (STRAAL_M * 2) + 0.5);
  const vorm = laatGolven(plat.rotateX(-Math.PI / 2), STRAAL_M, plek);
  const cirkel = { value: new THREE.Vector3() };
  const fotogrond = new THREE.MeshStandardMaterial({ map: foto, roughness: 0.85 });
  const binnen = new THREE.Mesh(vorm, metSneeuw(fotogrond, { cirkel, maat: STRAAL_M * 2 }));
  const buiten = new THREE.Mesh(
    new THREE.ShapeGeometry(maakVorm(vierkant(3000), [vierkant(STRAAL_M - 1)])),
    metSneeuw(new THREE.MeshStandardMaterial({ color: '#4d4a48', roughness: 1 })),
  );
  buiten.position.y = -0.3;
  binnen.receiveShadow = true;
  const groep = new THREE.Group().add(binnen, buiten);
  buiten.rotateX(-Math.PI / 2);
  return {
    groep,
    foto,
    /** Midden (x, z) en straal van de echte straten; daar gaat de foto weg. Zonder straten is de straal nul. */
    cirkel,
    zetCirkel(x: number, z: number, straal: number) {
      cirkel.value.set(x, z, straal);
      binnen.position.y = straal > 0 ? DIEPTE_ONDER_STRAAT : 0;
    },
    opruimen: () => foto.dispose(),
  };
}
