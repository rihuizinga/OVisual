import * as THREE from 'three';
import { DUIF, DUIFHALS, GOUD, SMEEDIJZER } from '../kleuren';
import { maakStandplaats, MIDDEN_MARKT, type Werkstuk } from '../neerzetten';
import { maakMetselaar, type Metselaar } from '../vorm/metselaar';
import { staaf } from '../vorm/sieraad';
import { blok, plaatje } from '../vorm/vormen';
import { GROEPEN, kiesPlek, PER_GROEP, PLEKKEN, scharrel, SCHRIK_M, vlieg, ZWERM, type Duifstand } from './duifstand';

const DICHTBIJ_M = 50;
const WEG_M = 65;
const DUIVEN = GROEPEN * PER_GROEP;
/** Als de lantaarns zo fel branden, slapen de duiven. */
const NACHT = 0.6;

/** Stadsduif van dertig centimeter die naar voren (z) kijkt. */
export function bouwDuif(m: Metselaar) {
  staaf(m, [0, 0.13, -0.09], [0, 0.145, 0.05], 0.045, 0.06, DUIF, 4);
  staaf(m, [0, 0.17, 0.08], [0, 0.23, 0.105], 0.038, 0.028, DUIFHALS, 4);
  staaf(m, [0, 0.245, 0.105], [0, 0.247, 0.12], 0.026, 0.02, DUIF, 3);
  m.vlak([[-0.007, 0.243, 0.135], [0.007, 0.243, 0.135], [0, 0.236, 0.155]], SMEEDIJZER, [[0, 1, 2], [0, 2, 1]]);
  blok(m, [-0.032, 0.115, -0.24], [0.032, 0.13, -0.1], DUIF);
  for (const x of [-0.022, 0.022]) plaatje(m, x, 0.007, 0, 0.1, 0.01, GOUD);
}

interface Groep {
  plek: number;
  vorige: number;
  /** Tijd waarop ze opvlogen. */
  op: number;
}

/** Laat een groepje opvliegen naar een plek ver van de wandelaar. */
function vliegOp(groepen: readonly Groep[], g: number, wandelaar: readonly [number, number], nu: number) {
  const nieuw = kiesPlek(groepen.map(({ plek }) => plek), wandelaar);
  Object.assign(groepen[g]!, { vorige: groepen[g]!.plek, plek: nieuw, op: nu });
  ZWERM.plek[g] = nieuw;
  ZWERM.opgevlogen[g]!++;
}

/** Groepjes duiven die scharrelen, en opvliegen als je te dichtbij komt. `lampen` is 1 als het nacht is. */
export function maakDuiven(materiaal: THREE.Material, lampen: { value: number }, klok = () => performance.now() / 1000): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(MIDDEN_MARKT);
  const groepen = Array.from({ length: GROEPEN }, (_, i): Groep => ({ plek: i, vorige: i, op: -100 }));
  ZWERM.plek = groepen.map(({ plek }) => plek);
  const matrix = new THREE.Matrix4();
  const [plaats, draai, maat, hoeken] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Euler(0, 0, 0, 'YXZ')];
  let zwerm: THREE.InstancedMesh | null = null;

  function zetDuif(i: number, { x, y, z, draai: naar, knik, vleugel }: Duifstand) {
    draai.setFromEuler(hoeken.set(knik, naar, 0));
    zwerm!.setMatrixAt(i, matrix.compose(plaats.set(x, y, z), draai, maat.set(1 + 2.6 * vleugel, 1, 1)));
  }
  function beweeg(x: number, z: number) {
    const nu = klok();
    groepen.forEach((stel, g) => {
      const plek = PLEKKEN[stel.plek]!;
      if (nu - stel.op > 4 && Math.hypot(plek[0] - x, plek[1] - z) < SCHRIK_M) vliegOp(groepen, g, [x, z], nu);
      const [van, naar] = [PLEKKEN[stel.vorige]!, PLEKKEN[stel.plek]!];
      for (let k = 0; k < PER_GROEP; k++) {
        const duif = g * PER_GROEP + k;
        const vlucht = vlieg(duif, van, naar, nu - stel.op);
        if (vlucht) zetDuif(duif, vlucht);
        else {
          const stand = scharrel(duif, nu);
          zetDuif(duif, { ...stand, x: stand.x + naar[0], z: stand.z + naar[1] });
        }
      }
    });
    zwerm!.instanceMatrix.needsUpdate = true;
  }
  function ruimOp() {
    zwerm?.removeFromParent();
    zwerm?.geometry.dispose();
    zwerm?.dispose();
    zwerm = null;
    ZWERM.wakker = false;
  }
  return {
    groep, zet,
    ververs(camera) {
      const afstand = ver(camera);
      if (afstand > WEG_M) ruimOp();
      if (!zwerm && afstand > DICHTBIJ_M) return false;
      if (!zwerm) {
        const m = maakMetselaar();
        bouwDuif(m);
        zwerm = voegToe(new THREE.InstancedMesh(m.klaar(), materiaal, DUIVEN));
        // Ze vliegen over het hele plein; steeds opnieuw meten kost meer dan altijd tekenen.
        zwerm.frustumCulled = zwerm.castShadow = false;
      }
      zwerm.visible = ZWERM.wakker = lampen.value < NACHT;
      if (zwerm.visible) beweeg(camera.x - groep.position.x, camera.z - groep.position.z);
      return false;
    },
    opruimen() {
      ruimOp();
      groep.removeFromParent();
    },
  };
}
