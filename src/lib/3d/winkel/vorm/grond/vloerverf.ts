import { VLOERFUNCTIES } from '../../../materiaal/glsl/kies';
import { VLOER, type Vloersteen } from '../../../materiaal/soorten';
import { stijlVan } from '../stijl/stijl';
import { isGezellig, staJeBuiten, type Indeling } from '../../indeling/typen';

export interface Vloerkeuze {
  soort: Vloersteen;
  /** De gedeelde vloeren zijn gemaakt voor daglicht; het lamplicht van een winkel is zachter. */
  helder: number;
  /** Kleur van de tegels, om en om. */
  tegels: readonly [readonly number[], readonly number[]];
  /** Deurmat bij de ingang: halve breedte, en van en tot in de diepte. */
  mat: readonly [half: number, van: number, tot: number];
}

const EFFEN: Vloerkeuze['tegels'] = [[1, 1, 1], [1, 1, 1]];

export function kiesVloer({ soort, sluis }: Pick<Indeling, 'soort' | 'sluis'>): Vloerkeuze {
  const mat = sluis ? [sluis.half - 0.12, -0.08, sluis.z + 0.12] as const : [staJeBuiten(soort) ? 0 : 0.85, -0.12, -1.02] as const;
  const { vloer } = stijlVan(soort);
  if (vloer) return { ...vloer, mat };
  return isGezellig(soort) ? { soort: 'hout', helder: 1.9, mat, tegels: EFFEN } : { soort: 'terrazzo', helder: 1.7, mat, tegels: EFFEN };
}

export const VLOERKOP = `
  uniform vec3 matvak;
  uniform float helder;
  uniform vec3 tegelEen;
  uniform vec3 tegelTwee;
  ${VLOERFUNCTIES}
`;

/** Dezelfde vloer als in het station, maar in het licht van de winkel. Op de mat spiegelt niets. */
export const vloerkleur = ({ soort }: Vloerkeuze) => `
  vec2 vloerPix = max(fwidth(vPlek.xz), vec2(1e-5));
  bool opMat = abs(vPlek.x) < matvak.x && vPlek.z < matvak.y && vPlek.z > matvak.z;
  Vloer grond = kiesVloer(opMat ? ${VLOER.deurmat} : ${VLOER[soort]}, vPlek.xz, vloerPix);
  slijt(grond, vPlek.xz, vloerPix, 0.45, !opMat, false);
  // Tegels van dertig centimeter; van ver lopen de randen zacht in elkaar over.
  vec2 ruit = abs(fract(vPlek.xz / 0.6) - 0.5) - 0.25;
  vec2 rand = clamp(ruit / (vloerPix / 0.6) * 0.5, -0.5, 0.5);
  if (!opMat) grond.kleur *= mix(tegelEen, tegelTwee, 0.5 - 2.0 * rand.x * rand.y);
  outgoingLight = grond.kleur * (opMat ? 1.3 : helder);
  float spiegel = opMat ? 0.0 : 1.0 - 0.7 * grond.voeg;
`;
