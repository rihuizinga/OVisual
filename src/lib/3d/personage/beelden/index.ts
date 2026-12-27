import { POSE, POSE_MAAT, VOET, zetArm, type Pose } from '../beweging/pose';
import { onderdeel } from '../onderdelen';
import { ENKEL_Y } from '../vorm/skelet';
import { bakBeeld, type Beeld } from './bakken';
import { gelaat } from './gelaat';
import { boek, gewaad, silhouet } from './gewaad';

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

/** Van heel dichtbij, voor gewoon gebruik, en voor verderop. */
export type Beeldmaat = 'dichtbij' | 'midden' | 'ver';

/** Hugo de Groot: een boek in de linkerhand voor zijn borst, en de rechterhand open alsof hij iets uitlegt. */
function hugo(maat: Beeldmaat): Beeld {
  const p = sta();
  zetArm(p, POSE.armL, 1, 0.42, -0.04, 0.62, 1.42, 0.5, 0.1, 0.55);
  zetArm(p, POSE.armR, 1, 0.18, 0.02, 0.05, 0.62, 0.9, 0, 0.35);
  const los = { vorm: boek().maak() };
  if (maat === 'ver') return bakBeeld(p, [{ vorm: silhouet().maak() }, los]);
  const namen = ['huid', 'haar:golvend', ...(maat === 'dichtbij' ? ['schoen:sneakers'] : [])];
  const lijf = namen.map((naam) => ({ vorm: onderdeel(naam), grof: true }));
  return bakBeeld(p, [...lijf, { vorm: gelaat(maat === 'dichtbij').maak() }, { vorm: gewaad(maat).maak() }, los]);
}

const MAKERS = { hugo };
export type Beeldsoort = keyof typeof MAKERS;

/** Maakt een standbeeld. Doe dit één keer per maat en deel het. */
export const maakBeeld = (soort: Beeldsoort, maat: Beeldmaat = 'midden'): Beeld => MAKERS[soort](maat);
