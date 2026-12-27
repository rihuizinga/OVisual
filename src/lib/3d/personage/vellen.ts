import * as THREE from 'three';
import { onderdeel } from './onderdelen';
import { maakContactvorm } from './tekening/contact';

export interface Vel {
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry>;
  wie: THREE.InstancedBufferAttribute;
  aantal: number;
}

/** Achter de naam van een onderdeel: dezelfde vorm met veel minder driehoeken. */
export const LICHT = '~';

/** Vellen van een vorm voor iedereen samen: één tekenopdracht, met per keer het nummer van de persoon. */
function maakVel(naam: string, mensen: number, materiaal: THREE.Material, eigen?: THREE.BufferGeometry): Vel {
  const licht = naam.endsWith(LICHT);
  const bron = eigen ?? onderdeel(licht ? naam.slice(0, -LICHT.length) : naam);
  const vorm = new THREE.InstancedBufferGeometry();
  // Eigen lijsten met gedeelde getallen: opruimen raakt zo geen andere groep.
  for (const [soort, deel] of Object.entries(bron.attributes)) {
    vorm.setAttribute(soort, new THREE.BufferAttribute((deel as THREE.BufferAttribute).array, deel.itemSize, deel.normalized));
  }
  vorm.setIndex(new THREE.BufferAttribute(licht ? (bron.userData.grof as Uint32Array) : bron.index!.array, 1));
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
    /** Eén eenvoudige vorm die alleen schaduw geeft en zelf onzichtbaar blijft. */
    schim(schaduw: THREE.Material): Vel {
      const nieuw = maakVel('verweg', mensen, materiaal);
      const { mesh } = nieuw;
      mesh.name = 'schaduw';
      mesh.castShadow = true;
      mesh.customDepthMaterial = schaduw;
      mesh.onBeforeShadow = () => void (mesh.geometry.instanceCount = nieuw.aantal);
      mesh.onBeforeRender = () => void (mesh.geometry.instanceCount = 0);
      lijst.push(nieuw);
      groep.add(mesh);
      return nieuw;
    },
    /** Vlekken op de vloer onder de voeten. */
    contact(materiaalOpDeVloer: THREE.Material): Vel {
      const nieuw = maakVel('contact', mensen, materiaalOpDeVloer, maakContactvorm());
      nieuw.mesh.receiveShadow = false;
      lijst.push(nieuw);
      groep.add(nieuw.mesh);
      return nieuw;
    },
    /** Geeft alle vellen met mensen een ander materiaal; schaduwen en vlekken houden hun eigen. */
    verf(anders: THREE.Material) {
      for (const { mesh } of opNaam.values()) mesh.material = anders;
    },
    leeg() {
      for (const deel of lijst) deel.aantal = 0;
    },
    /** Laat elk vel zoveel mensen tekenen als er zijn ingedeeld. */
    klaar() {
      for (const { mesh, wie, aantal } of lijst) {
        mesh.geometry.instanceCount = aantal;
        mesh.visible = aantal > 0;
        wie.clearUpdateRanges();
        wie.addUpdateRange(0, aantal);
        wie.needsUpdate = aantal > 0;
      }
    },
  };
}

export function voeg(deel: Vel, nummer: number) {
  deel.wie.array[deel.aantal++] = nummer;
}
