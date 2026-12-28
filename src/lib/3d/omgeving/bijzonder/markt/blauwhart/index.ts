import * as THREE from 'three';
import type { Gevelstand } from '../../../pand/materiaal';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { KIJKT_NAAR, PLEK } from './maten';
import { bouwHart } from './vorm';

/** Verder weg is het een stip achter de huizen. */
const ZICHT_M = 260;
/** Van binnenuit verlicht: genoeg om 's nachts te gloeien, zonder de straat eromheen te verblinden. */
const LICHT = 1.5;
/** Zuiver blauw wordt in het nachtbeeld paars; met wat groen erbij blijft het kobaltblauw. */
const GLOED = new THREE.Color(0.5, 7, 1);

/** Het Blauwe Hart: blauw glas in een stalen frame, 's avonds van binnenuit verlicht. */
export function maakBlauwHart({ lampen }: Pick<Gevelstand, 'lampen'>): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats({ PLEK, KIJKT_NAAR });
  const { glas, staal } = bouwHart();
  const blauw = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.15, emissive: GLOED });
  // Elke plaat gloeit in zijn eigen tint.
  blauw.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;');
  };
  const grijs = new THREE.MeshStandardMaterial({ color: '#4d5158', roughness: 0.45, metalness: 0.6 });
  voegToe(new THREE.Mesh(glas, blauw));
  voegToe(new THREE.Mesh(staal, grijs));
  return {
    groep, zet,
    ververs(camera) {
      groep.visible = ver(camera) < ZICHT_M;
      blauw.emissiveIntensity = lampen.value * LICHT;
      return false;
    },
    opruimen() {
      for (const deel of [glas, staal, blauw, grijs]) deel.dispose();
      groep.removeFromParent();
    },
  };
}
