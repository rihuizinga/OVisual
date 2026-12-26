import * as THREE from 'three';
import { onderdeel } from './onderdelen';

export interface Vel {
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry>;
  wie: THREE.InstancedBufferAttribute;
  aantal: number;
}

/** Vellen van een vorm voor iedereen samen: één tekenopdracht, met per keer het nummer van de persoon. */
function maakVel(naam: string, mensen: number, materiaal: THREE.Material): Vel {
  const bron = onderdeel(naam);
  const vorm = new THREE.InstancedBufferGeometry();
  // Eigen lijsten met gedeelde getallen: opruimen raakt zo geen andere groep.
  for (const [soort, deel] of Object.entries(bron.attributes)) {
    vorm.setAttribute(soort, new THREE.BufferAttribute((deel as THREE.BufferAttribute).array, deel.itemSize, deel.normalized));
  }
  vorm.setIndex(new THREE.BufferAttribute(bron.index!.array, 1));
  const wie = new THREE.InstancedBufferAttribute(new Float32Array(mensen), 1);
  wie.setUsage(THREE.DynamicDrawUsage);
  vorm.setAttribute('wie', wie);
  vorm.instanceCount = 0;
  const mesh = new THREE.Mesh(vorm, materiaal);
  mesh.name = naam;
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.visible = false;
  return { mesh, wie, aantal: 0 };
}

/** Houdt per onderdeel één vel bij en maakt het pas als iemand het draagt. */
export function maakVellen(groep: THREE.Group, mensen: number, materiaal: THREE.Material) {
  const opNaam = new Map<string, Vel>();
  const lijst: Vel[] = [];
  return {
    lijst,
    vel(naam: string): Vel {
      const bekend = opNaam.get(naam);
      if (bekend) return bekend;
      const nieuw = maakVel(naam, mensen, materiaal);
      opNaam.set(naam, nieuw);
      lijst.push(nieuw);
      groep.add(nieuw.mesh);
      return nieuw;
    },
    leeg() {
      for (const deel of lijst) deel.aantal = 0;
    },
    /** Laat elk vel zoveel mensen tekenen als er zijn ingedeeld. */
    klaar() {
      for (const { mesh, wie, aantal } of lijst) {
        mesh.geometry.instanceCount = aantal;
        mesh.visible = aantal > 0;
        wie.needsUpdate = true;
      }
    },
  };
}

export function voeg(deel: Vel, nummer: number) {
  deel.wie.array[deel.aantal++] = nummer;
}
