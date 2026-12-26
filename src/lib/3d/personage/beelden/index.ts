import type * as THREE from 'three';
import { POSE, POSE_MAAT, VOET, zetArm, type Pose } from '../beweging/pose';
import { onderdeel } from '../onderdelen';
import { ENKEL_Y } from '../vorm/skelet';
import { bakBeeld, type Beeld } from './bakken';
import { boek, gewaad } from './gewaad';

export type { Beeld };

/** Rustig staan, met het gewicht op het rechterbeen. */
function sta(): Pose {
  const p = new Float32Array(POSE_MAAT);
  Object.assign(p, { [POSE.bekkenX]: 0.02, [POSE.bekkenY]: -0.012, [POSE.bekkenRol]: 0.035, [POSE.rugRol]: -0.045, [POSE.rugBuig]: 0.03 });
  Object.assign(p, { [POSE.hoofdDraai]: 0.22, [POSE.hoofdKnik]: -0.05, [POSE.rugDraai]: 0.05 });
  for (const [voet, kant] of [[POSE.voetL, -1], [POSE.voetR, 1]] as const) {
    p[voet + VOET.x] = kant * 0.02;
    p[voet + VOET.y] = ENKEL_Y;
    p[voet + VOET.z] = kant < 0 ? -0.07 : 0.02;
    p[voet + VOET.draai] = 0.2;
  }
  return p;
}

/** Hugo de Groot: een boek in de linkerhand voor zijn borst, en de rechterhand open alsof hij iets uitlegt. */
function hugo(licht: boolean): Beeld {
  const p = sta();
  zetArm(p, POSE.armL, 1, 0.42, -0.04, 0.62, 1.42, 0.5, 0.1, 0.55);
  zetArm(p, POSE.armR, 1, 0.18, 0.02, 0.05, 0.62, 0.9, 0, 0.35);
  const lijf = licht ? [] : ['huid', 'haar:golvend', 'baard:vol', 'schoen:sneakers'];
  const eigen: THREE.BufferGeometry[] = [gewaad(licht).maak(), boek().maak()];
  return bakBeeld(p, [...lijf.map((naam) => ({ vorm: onderdeel(naam), grof: true })), ...eigen.map((vorm) => ({ vorm }))]);
}

const MAKERS = { hugo };
export type Beeldsoort = keyof typeof MAKERS;

/** Maakt een standbeeld. Doe dit één keer en deel het; `licht` heeft een tiende van de driehoeken, voor verderop. */
export const maakBeeld = (soort: Beeldsoort, licht = false): Beeld => MAKERS[soort](licht);
