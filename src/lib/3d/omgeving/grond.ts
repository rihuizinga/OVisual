import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../spoor/spoorpad';
import { maakVorm } from '../spoor/vlakken';
import { STRAAL_M } from '../spoor/wereld';
import { KAARTVLAK, laadLuchtfoto, tekenKaart } from './kaartbeeld';

const vierkant = (r: number): Punt[] => [[-r, -r], [r, -r], [r, r], [-r, r]];

/** Grond met openingen waar trappen naar beneden gaan; als luchtfoto of als kaart. */
export function maakGrond(plek: Coordinaat, gaten: Punt[][], vraagBeeld: () => void) {
  const foto = laadLuchtfoto(plek, STRAAL_M, vraagBeeld);
  const vorm = new THREE.ShapeGeometry(maakVorm(vierkant(STRAAL_M), gaten));
  const [punt, uv] = [vorm.getAttribute('position'), vorm.getAttribute('uv')];
  for (let i = 0; i < punt.count; i++) uv.setXY(i, punt.getX(i) / (STRAAL_M * 2) + 0.5, punt.getY(i) / (STRAAL_M * 2) + 0.5);
  const echt = new THREE.MeshStandardMaterial({ map: foto, roughness: 0.85 });
  const kaart = new THREE.MeshStandardMaterial({ color: KAARTVLAK, roughness: 1 });
  const binnen = new THREE.Mesh(vorm, echt);
  const buiten = new THREE.Mesh(
    new THREE.ShapeGeometry(maakVorm(vierkant(3000), [vierkant(STRAAL_M - 1)])),
    new THREE.MeshStandardMaterial({ roughness: 1 }),
  );
  buiten.position.y = -0.3;
  binnen.receiveShadow = true;
  const groep = new THREE.Group().add(binnen, buiten);
  groep.children.forEach((deel) => deel.rotateX(-Math.PI / 2));
  let kaartGevraagd = false;
  let gestopt = false;

  return {
    groep,
    foto,
    alsKaart(aan: boolean) {
      binnen.material = aan ? kaart : echt;
      buiten.material.color.set(aan ? KAARTVLAK : '#4d4a48');
      if (!aan || kaartGevraagd) return;
      kaartGevraagd = true;
      tekenKaart(plek).then(
        (textuur) => {
          if (gestopt) return textuur.dispose();
          kaart.map = textuur;
          kaart.color.set('#ffffff');
          kaart.needsUpdate = true;
          vraagBeeld();
        },
        // Zonder kaartlagen blijft de effen ondergrond staan.
        () => {},
      );
    },
    opruimen() {
      gestopt = true;
      foto.dispose();
      kaart.map?.dispose();
    },
  };
}
