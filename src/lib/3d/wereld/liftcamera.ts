import * as THREE from 'three';
import type { Punt } from '../spoor/spoorpad';
import { ligtIn } from '../spoor/wereld';
import type { Navigatie, Plaats } from './typen';

/** Zo hoog hangt de camera boven de vloer van de cabine; het plafond zit op 2,28 meter. */
const HANG_M = 1.92;
/** Zo ver van de wand van de schacht, zodat de hoekstijlen buiten beeld blijven. */
const VAN_WAND_M = 0.3;
/** Hier kijkt hij naar: ongeveer je schouders. */
const KIJK_M = 1.22;
/** Een telefoon is smal: kijk vooral naar jezelf, en een beetje vooruit. */
const OP_JOU = 0.78;
/** Een cabine is krap: dan kijk je breder. */
export const LIFT_FOV = 84;
/** Wisselt pas van hoek als een andere duidelijk beter is, anders springt het beeld heen en weer. */
const BETER_M = 0.35;

const middenVan = (vlak: readonly Punt[]): Punt =>
  [vlak.reduce((som, [x]) => som + x, 0) / vlak.length, vlak.reduce((som, [, z]) => som + z, 0) / vlak.length];

/** In welke lift je staat. Tussen twee verdiepingen ligt er geen vaste vloer; dan geldt de laatste. */
export function maakLiftzoeker(navigatie: Pick<Navigatie, 'vloerBij'>) {
  let vlak: readonly Punt[] | null = null;
  return (ik: Plaats): readonly Punt[] | null => {
    const vloer = navigatie.vloerBij(ik);
    if (vloer?.soort === 'lift') vlak = vloer.vlak;
    else if (vloer || !vlak || !ligtIn([ik.x, ik.z], vlak)) vlak = null;
    return vlak;
  };
}

/** De hoek van de cabine van waaruit je jezelf én de kant waar je heen kijkt het best ziet. */
export function kiesHoek(vlak: readonly Punt[], ik: Plaats, kijkhoek: number, vorige: Punt | null): Punt {
  const [mx, mz] = middenVan(vlak);
  const [kx, kz] = [Math.sin(kijkhoek), -Math.cos(kijkhoek)];
  const hoeken = vlak.map(([x, z]): Punt => {
    const lang = Math.hypot(x - mx, z - mz) || 1;
    const deel = 1 - (VAN_WAND_M * Math.SQRT2) / lang;
    return [mx + (x - mx) * deel, mz + (z - mz) * deel];
  });
  const punten = ([x, z]: Punt) => Math.hypot(x - ik.x, z - ik.z) - 1.2 * ((x - mx) * kx + (z - mz) * kz);
  const beste = hoeken.reduce((a, b) => (punten(b) > punten(a) ? b : a));
  const oud = vorige && hoeken.find(([x, z]) => Math.hypot(x - vorige[0], z - vorige[1]) < 0.01);
  return oud && punten(beste) - punten(oud) < BETER_M ? oud : beste;
}

/** Camera in een hoek van de cabine, vlak onder het plafond: je ziet jezelf, de deuren en de hal achter het glas. */
export function maakLiftcamera() {
  const [plek, doel] = [new THREE.Vector3(), new THREE.Vector3()];
  const omhoog = new THREE.Vector3(0, 1, 0);
  const matrix = new THREE.Matrix4();
  let hoek: Punt | null = null;
  return {
    plek,
    draai: new THREE.Quaternion(),
    vergeet: () => void (hoek = null),
    ververs(sec: number, ik: Plaats, kijkhoek: number, vlak: readonly Punt[]) {
      const eerste = hoek === null;
      hoek = kiesHoek(vlak, ik, kijkhoek, hoek);
      const mee = eerste ? 1 : 1 - Math.exp(-sec * 4);
      const [mx, mz] = middenVan(vlak);
      plek.set(plek.x + (hoek[0] - plek.x) * mee, ik.y + HANG_M, plek.z + (hoek[1] - plek.z) * mee);
      const [vx, vz] = [mx + Math.sin(kijkhoek) * 0.8, mz - Math.cos(kijkhoek) * 0.8];
      doel.set(vx + (ik.x - vx) * OP_JOU, ik.y + KIJK_M, vz + (ik.z - vz) * OP_JOU);
      this.draai.setFromRotationMatrix(matrix.lookAt(plek, doel, omhoog));
    },
  };
}
