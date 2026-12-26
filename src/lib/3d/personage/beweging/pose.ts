/** Getallen die één houding beschrijven; bewegingen mengen deze en `botten.ts` maakt er een skelet van. */
export const POSE = {
  bekkenX: 0,
  bekkenY: 1,
  bekkenZ: 2,
  bekkenKantel: 3,
  bekkenDraai: 4,
  bekkenRol: 5,
  rugBuig: 6,
  rugDraai: 7,
  rugRol: 8,
  hoofdKnik: 9,
  hoofdDraai: 10,
  hoofdRol: 11,
  schouders: 12,
  armL: 13,
  armR: 21,
  voetL: 29,
  voetR: 35,
  kantel: 41,
  til: 42,
  wapper: 43,
  /** Bolle wangen, met getuite lippen. */
  wangen: 44,
  /** Extra buiging van vingertoppen en duim, bovenop de kromming van de hele hand. */
  topL: 45,
  topR: 46,
  duimL: 47,
  duimR: 48,
  /** Voeten opzij gekanteld, als de benen zijwaarts gaan. */
  rolL: 49,
  rolR: 50,
} as const;
export const POSE_MAAT = 51;

/** Plek binnen een arm. Positief is naar voren, naar buiten, of buigen. */
export const ARM = { heffen: 0, zij: 1, draai: 2, elleboog: 3, onderarm: 4, pols: 5, polsZij: 6, vingers: 7 } as const;
/** Plek binnen een voet: de enkel ten opzichte van het midden onder het lijf. */
export const VOET = { x: 0, y: 1, z: 2, kantel: 3, draai: 4, teen: 5 } as const;

export type Pose = Float32Array;

/** Schuift één getal een deel `w` op naar `waarde`. */
export function naar(p: Pose, plek: number, waarde: number, w: number) {
  p[plek]! += (waarde - p[plek]!) * w;
}

export function mengPose(uit: Pose, met: Pose, w: number) {
  if (w >= 1) uit.set(met);
  else for (let i = 0; i < POSE_MAAT; i++) uit[i]! += (met[i]! - uit[i]!) * w;
}

/** Zet een hele arm: heffen, zij, draai, elleboog, onderarm, pols, vingers. */
export function zetArm(
  p: Pose,
  arm: number,
  w: number,
  heffen: number,
  zij: number,
  draai: number,
  elleboog: number,
  onderarm: number,
  pols: number,
  vingers: number,
) {
  naar(p, arm, heffen, w);
  naar(p, arm + 1, zij, w);
  naar(p, arm + 2, draai, w);
  naar(p, arm + 3, elleboog, w);
  naar(p, arm + 4, onderarm, w);
  naar(p, arm + 5, pols, w);
  naar(p, arm + 6, 0, w);
  naar(p, arm + 7, vingers, w);
}
