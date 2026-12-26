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
  zit?: boolean;
}

export interface Uiterlijk {
  jas: string;
  broek: string;
  huid: string;
  haar: string;
  /** Kerstmuts in plaats van haar; `haar` is dan de kleur van de muts. */
  muts?: boolean;
  lengte: number;
}

interface Deel {
  vorm: THREE.BufferGeometry;
  kleur: 'jas' | 'broek' | 'huid' | 'haar' | 'schoen' | 'bont';
  /** Draaipunt vanaf de voeten. */
  punt: [number, number, number];
  /** Hoe ver en welke kant op dit deel meezwaait bij het lopen. */
  zwaai: number;
  /** Draaipunt en draaiing als iemand zit; anders blijft het deel gewoon. */
  /** Alleen voor wie een muts draagt. */
  muts?: boolean;
  zittend?: { omhoog: number; vooruit: number; draai: number };
}

const WEG = new THREE.Matrix4().makeScale(0, 0, 0);
const SCHOEN = '#1c1b1f';
const HEUP_Y = 0.86;
const SCHOUDER_Y = 1.4;
const KNIE_M = 0.42;
const BOVENBEEN = { omhoog: 0, vooruit: 0, draai: 1.5 };
const ONDERBEEN = { omhoog: KNIE_M, vooruit: KNIE_M, draai: 0 };

const kleurVan = (mens: Uiterlijk, kleur: Deel['kleur']) =>
  kleur === 'schoen' ? SCHOEN : kleur === 'bont' ? '#f6f3ec' : mens[kleur];

/** Een scheve punt met een witte rand en een bolletje. */
function maakMuts(): Deel[] {
  const los = { punt: [0, 1.72, 0.02] as Deel['punt'], zwaai: 0, muts: true };
  return [
    { ...los, kleur: 'haar', vorm: new THREE.ConeGeometry(0.12, 0.26, 14).translate(0, 0.12, 0).rotateX(0.45) },
    { ...los, kleur: 'bont', vorm: new THREE.TorusGeometry(0.122, 0.028, 8, 18).rotateX(Math.PI / 2 + 0.32) },
    { ...los, kleur: 'bont', vorm: new THREE.SphereGeometry(0.038, 10, 8).translate(0, 0.24, 0.115) },
  ];
}

/** Eenvoudige, ronde figuren: herkenbaar als mens, en licht genoeg voor een volle stationshal. */
function maakDelen(metMuts: boolean): Deel[] {
  const capsule = (straal: number, lengte: number, onder: number) =>
    new THREE.CapsuleGeometry(straal, lengte, 2, 8).translate(0, -onder, 0);
  const schoen = new THREE.BoxGeometry(0.11, 0.09, 0.27).translate(0, -0.81, -0.05);
  const paar = (deel: Omit<Deel, 'punt'>, x: number, y: number): Deel[] =>
    [-1, 1].map((kant) => ({ ...deel, punt: [x * kant, y, 0], zwaai: deel.zwaai * kant }));
  // Weinig hoeken: er staan er soms honderd in beeld, en rond genoeg zijn ze ook zo.
  return [
    ...paar({ vorm: capsule(0.085, 0.3, 0.22), kleur: 'broek', zwaai: 0.55, zittend: BOVENBEEN }, 0.1, HEUP_Y),
    ...paar({ vorm: capsule(0.075, 0.3, 0.6), kleur: 'broek', zwaai: 0.55, zittend: ONDERBEEN }, 0.1, HEUP_Y),
    ...paar({ vorm: schoen, kleur: 'schoen', zwaai: 0.55, zittend: ONDERBEEN }, 0.1, HEUP_Y),
    ...paar({ vorm: capsule(0.052, 0.46, 0.27), kleur: 'jas', zwaai: -0.42 }, 0.232, SCHOUDER_Y),
    ...paar({ vorm: new THREE.SphereGeometry(0.05, 7, 5).translate(0, -0.6, 0), kleur: 'huid', zwaai: -0.42 }, 0.232, SCHOUDER_Y),
    { vorm: new THREE.CapsuleGeometry(0.165, 0.34, 3, 12).scale(1.12, 1, 0.68), kleur: 'jas', punt: [0, 1.2, 0], zwaai: 0 },
    // De onderrand van de jas valt recht over de heupen.
    { vorm: new THREE.CylinderGeometry(0.183, 0.2, 0.42, 14).scale(1, 1, 0.7), kleur: 'jas', punt: [0, 1, 0], zwaai: 0 },
    { vorm: new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10), kleur: 'huid', punt: [0, 1.5, 0], zwaai: 0 },
    { vorm: new THREE.SphereGeometry(0.115, 12, 9).scale(0.95, 1.18, 1), kleur: 'huid', punt: [0, 1.63, -0.01], zwaai: 0 },
    {
      vorm: new THREE.SphereGeometry(0.128, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).rotateX(0.32),
      kleur: 'haar', punt: [0, 1.65, 0.012], zwaai: 0,
    },
    ...(metMuts ? maakMuts() : []),
  ];
}

/** Tekent `mensen` tegelijk; elk lichaamsdeel is één tekenopdracht voor iedereen samen. */
export function maakFiguren(mensen: readonly Uiterlijk[]) {
  const groep = new THREE.Group();
  const delen = maakDelen(mensen.some(({ muts }) => muts)).map((deel) => {
    const reeks = new THREE.InstancedMesh(deel.vorm, new THREE.MeshStandardMaterial({ roughness: 0.85 }), Math.max(1, mensen.length));
    reeks.count = mensen.length;
    reeks.castShadow = true;
    // Mensen lopen; een vaste omhulling zou ze te vroeg uit beeld halen.
    reeks.frustumCulled = false;
    mensen.forEach((mens, i) => reeks.setColorAt(i, new THREE.Color(kleurVan(mens, deel.kleur))));
    groep.add(reeks);
    return { ...deel, reeks };
  });
  const [lijf, lid, draai] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];

  return {
    groep,
    zet(i: number, { x, y, z, hoek, pas, tempo, zit = false }: Houding) {
      const { lengte } = mensen[i]!;
      const veer = Math.abs(Math.cos(pas)) * 0.035 * tempo;
      lijf.makeRotationY(-hoek).scale(new THREE.Vector3(lengte, lengte, lengte)).setPosition(x, y + veer - (zit ? KNIE_M * lengte : 0), z);
      for (const { reeks, punt: [px, py, pz], zwaai, zittend, muts } of delen) {
        if (muts && !mensen[i]!.muts) {
          reeks.setMatrixAt(i, WEG);
          continue;
        }
        const anders = zit && zittend;
        draai.makeRotationX(anders ? anders.draai : Math.sin(pas) * zwaai * Math.min(1, tempo));
        if (anders) draai.setPosition(px, py + anders.omhoog, pz - anders.vooruit);
        else draai.setPosition(px, py, pz);
        reeks.setMatrixAt(i, lid.multiplyMatrices(lijf, draai));
      }
    },
    klaar() {
      for (const { reeks } of delen) reeks.instanceMatrix.needsUpdate = true;
    },
  };
}
