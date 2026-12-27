import { VLOERFUNCTIES } from '../../../materiaal/glsl/kies';
import { VLOER, type Vloersteen } from '../../../materiaal/soorten';
import { isGezellig, staJeBuiten, type Indeling } from '../../indeling/typen';

export interface Vloerkeuze {
  soort: Vloersteen;
  /** De gedeelde vloeren zijn gemaakt voor daglicht; het lamplicht van een winkel is zachter. */
  helder: number;
  /** Deurmat bij de ingang: halve breedte, en van en tot in de diepte. */
  mat: readonly [half: number, van: number, tot: number];
}

export function kiesVloer({ soort, sluis }: Pick<Indeling, 'soort' | 'sluis'>): Vloerkeuze {
  const mat = sluis ? [sluis.half - 0.12, -0.08, sluis.z + 0.12] as const : [staJeBuiten(soort) ? 0 : 0.85, -0.12, -1.02] as const;
  return isGezellig(soort) ? { soort: 'hout', helder: 1.9, mat } : { soort: 'terrazzo', helder: 1.7, mat };
}

export const VLOERKOP = `
  uniform vec3 matvak;
  uniform float helder;
  ${VLOERFUNCTIES}
`;

/** Dezelfde vloer als in het station, maar in het licht van de winkel. Op de mat spiegelt niets. */
export const vloerkleur = ({ soort }: Vloerkeuze) => `
  vec2 vloerPix = max(fwidth(vPlek.xz), vec2(1e-5));
  bool opMat = abs(vPlek.x) < matvak.x && vPlek.z < matvak.y && vPlek.z > matvak.z;
  Vloer grond = kiesVloer(opMat ? ${VLOER.deurmat} : ${VLOER[soort]}, vPlek.xz, vloerPix);
  slijt(grond, vPlek.xz, vloerPix, 0.45, !opMat, false);
  outgoingLight = grond.kleur * (opMat ? 1.3 : helder);
  float spiegel = opMat ? 0.0 : 1.0 - 0.7 * grond.voeg;
`;
