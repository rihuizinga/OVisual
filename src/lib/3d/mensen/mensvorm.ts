import * as THREE from 'three';

/** Hoe iemand erbij staat. `pas` loopt door tijdens het lopen, `tempo` 0 is stilstaan. */
export interface Houding {
  x: number;
  y: number;
  z: number;
  /** Kijkrichting; 0 is naar het noorden, net als bij de loper. */
  hoek: number;
  pas: number;
  tempo: number;
}

export interface Uiterlijk {
  jas: string;
  broek: string;
  huid: string;
  haar: string;
  lengte: number;
}

interface Deel {
  vorm: THREE.BufferGeometry;
  kleur: 'jas' | 'broek' | 'huid' | 'haar' | 'schoen';
  /** Draaipunt vanaf de voeten. */
  punt: [number, number, number];
  /** Hoe ver en welke kant op dit deel meezwaait bij het lopen. */
  zwaai: number;
}

const SCHOEN = '#1c1b1f';
const HEUP_Y = 0.86;
const SCHOUDER_Y = 1.4;

/** Eenvoudige, ronde figuren: herkenbaar als mens, en licht genoeg voor een volle stationshal. */
function maakDelen(): Deel[] {
  const capsule = (straal: number, lengte: number, onder: number) =>
    new THREE.CapsuleGeometry(straal, lengte, 4, 10).translate(0, -onder, 0);
  const paar = (deel: Omit<Deel, 'punt'>, x: number, y: number): Deel[] =>
    [-1, 1].map((kant) => ({ ...deel, punt: [x * kant, y, 0], zwaai: deel.zwaai * kant }));
  return [
    ...paar({ vorm: capsule(0.085, 0.62, 0.38), kleur: 'broek', zwaai: 0.55 }, 0.1, HEUP_Y),
    ...paar({ vorm: new THREE.BoxGeometry(0.11, 0.09, 0.27).translate(0, -0.81, -0.05), kleur: 'schoen', zwaai: 0.55 }, 0.1, HEUP_Y),
    ...paar({ vorm: capsule(0.052, 0.46, 0.27), kleur: 'jas', zwaai: -0.42 }, 0.232, SCHOUDER_Y),
    ...paar({ vorm: new THREE.SphereGeometry(0.05, 10, 8).translate(0, -0.6, 0), kleur: 'huid', zwaai: -0.42 }, 0.232, SCHOUDER_Y),
    { vorm: new THREE.CapsuleGeometry(0.165, 0.34, 6, 14).scale(1.12, 1, 0.68), kleur: 'jas', punt: [0, 1.2, 0], zwaai: 0 },
    // De onderrand van de jas valt recht over de heupen.
    { vorm: new THREE.CylinderGeometry(0.183, 0.2, 0.42, 14).scale(1, 1, 0.7), kleur: 'jas', punt: [0, 1, 0], zwaai: 0 },
    { vorm: new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10), kleur: 'huid', punt: [0, 1.5, 0], zwaai: 0 },
    { vorm: new THREE.SphereGeometry(0.115, 16, 12).scale(0.95, 1.18, 1), kleur: 'huid', punt: [0, 1.63, -0.01], zwaai: 0 },
    {
      vorm: new THREE.SphereGeometry(0.128, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55).rotateX(0.32),
      kleur: 'haar', punt: [0, 1.65, 0.012], zwaai: 0,
    },
  ];
}

/** Tekent `mensen` tegelijk; elk lichaamsdeel is één tekenopdracht voor iedereen samen. */
export function maakFiguren(mensen: readonly Uiterlijk[]) {
  const groep = new THREE.Group();
  const delen = maakDelen().map((deel) => {
    const reeks = new THREE.InstancedMesh(deel.vorm, new THREE.MeshStandardMaterial({ roughness: 0.85 }), Math.max(1, mensen.length));
    reeks.count = mensen.length;
    reeks.castShadow = true;
    // Mensen lopen; een vaste omhulling zou ze te vroeg uit beeld halen.
    reeks.frustumCulled = false;
    mensen.forEach((mens, i) => reeks.setColorAt(i, new THREE.Color(deel.kleur === 'schoen' ? SCHOEN : mens[deel.kleur])));
    groep.add(reeks);
    return { ...deel, reeks };
  });
  const [lijf, lid, draai] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];

  return {
    groep,
    zet(i: number, { x, y, z, hoek, pas, tempo }: Houding) {
      const { lengte } = mensen[i]!;
      const veer = Math.abs(Math.cos(pas)) * 0.035 * tempo;
      lijf.makeRotationY(-hoek).scale(new THREE.Vector3(lengte, lengte, lengte)).setPosition(x, y + veer, z);
      for (const { reeks, punt, zwaai } of delen) {
        draai.makeRotationX(Math.sin(pas) * zwaai * Math.min(1, tempo)).setPosition(...punt);
        reeks.setMatrixAt(i, lid.multiplyMatrices(lijf, draai));
      }
    },
    klaar() {
      for (const { reeks } of delen) reeks.instanceMatrix.needsUpdate = true;
    },
  };
}
