import { glij, meng } from '../vorm/veld';
import { POSE, POSE_MAAT, VOET, type Pose } from './pose';
import { houdVoeten, schuift, schuifVoeten, VOOR } from './zitten/plaatsnemen';

/** Hoe lang iemand erover doet, in seconden. */
export const DUUR = { zitten: 1.1, opstaan: 1.2, wegrennen: 0.45, stoppen: 0.5, arm: 0.6 } as const;
/** Buiging bij het gaan zitten; verdeeld over heup en rug komt de romp zo uit op zo'n 35 graden. */
const LEUNEN = 0.92;

/** Zet één voet van `van` naar `naar`, met een boogje erin. */
function stapje(uit: Pose, naar: Pose, voet: number, t: number, hoog: number) {
  for (let k = 0; k < 6; k++) uit[voet + k] = meng(uit[voet + k]!, naar[voet + k]!, t);
  uit[voet + VOET.y]! += Math.sin(Math.PI * t) * hoog;
}

/** Zo ver vooruit staan de voeten van wie op een kade gaat zitten: de tenen net niet over de rand. */
const BIJ_RAND = -0.14;
/** Eerst door de knieën met de voeten bij de rand, dan één voor één de voeten eroverheen en omlaag. */
function overDeRand(uit: Pose, zit: Pose, t: number) {
  for (const [voet, later] of [[POSE.voetL, 0], [POSE.voetR, 0.1]] as const) {
    const [klaar, over, zakt] = [glij(later, 0.25 + later, t), glij(0.52 + later, 0.74 + later, t), glij(0.64 + later, 0.9 + later, t)];
    const [y, z] = [uit[voet + VOET.y]!, meng(uit[voet + VOET.z]!, BIJ_RAND, klaar)];
    for (let k = 0; k < 6; k++) uit[voet + k] = meng(uit[voet + k]!, zit[voet + k]!, zakt);
    uit[voet + VOET.y] = meng(y + (Math.sin(Math.PI * klaar) + Math.sin(Math.PI * Math.min(1, over))) * 0.04, zit[voet + VOET.y]!, zakt);
    uit[voet + VOET.z] = meng(z, zit[voet + VOET.z]! - 0.1 * (1 - zakt), over);
  }
}

const isVoet = (i: number) => i >= POSE.voetL && i < POSE.voetR + 6;
const isArm = (i: number) => i >= POSE.armL && i < POSE.armR + 8;

/**
 * Van staan (in `uit`) naar zitten: voeten naar voren, romp voorover, dan pas zakken en weer rechtop. Terug gaat het
 * dezelfde weg: eerst voorover, dan omhoog. `t` loopt van 0 tot 1. Met `vooraan` staan de voeten al goed en schuift het lijf.
 */
export function mengZitten(uit: Pose, zit: Pose, t: number, vooraan = false, voor = VOOR) {
  if (vooraan && voor > 0) houdVoeten(zit, uit, voor);
  if (t >= 1) {
    uit.set(zit);
    return;
  }
  const omlaag = glij(0.3, 0.95, t);
  const heupVooruit = meng(uit[POSE.bekkenZ]!, -0.25, glij(0, 0.36, t));
  for (let i = 0; i < POSE_MAAT; i++) {
    if (!isVoet(i)) uit[i] = meng(uit[i]!, zit[i]!, isArm(i) ? glij(0.35, 0.9, t) : omlaag);
  }
  uit[POSE.bekkenZ] = meng(heupVooruit, zit[POSE.bekkenZ]!, glij(0.38, 0.95, t));
  if (voor === 0) overDeRand(uit, zit, t);
  else if (vooraan) schuifVoeten(uit, zit, schuift(t), omlaag, voor);
  else {
    stapje(uit, zit, POSE.voetL, glij(0, 0.24, t), 0.05);
    stapje(uit, zit, POSE.voetR, glij(0.18, 0.42, t), 0.05);
  }
  const voorover = LEUNEN * glij(0.12, 0.5, t) * glij(1, 0.62, t);
  uit[POSE.bekkenKantel]! -= voorover * 0.4;
  uit[POSE.rugBuig]! -= voorover * 0.6;
  uit[POSE.hoofdKnik]! += voorover * 0.55;
}

/**
 * Stilvallen met een laatste stap: de voet die al onderweg was landt naast de andere, daarna schuift die bij.
 * `loop` is de pas waarin iemand stopte.
 */
export function mengStoppen(uit: Pose, loop: Pose, t: number, eerst: number, dan: number) {
  const rest = glij(0, 1, t);
  for (let i = 0; i < POSE_MAAT; i++) if (!isVoet(i)) uit[i] = meng(loop[i]!, uit[i]!, rest);
  for (let voet = eerst, keer = 0; keer < 2; keer++, voet = dan) {
    const deel = keer === 0 ? glij(0, 0.5, t) : glij(0.5, 1, t);
    const hoog = keer === 0 ? 0.03 : 0.045;
    for (let k = 0; k < 6; k++) uit[voet + k] = meng(loop[voet + k]!, uit[voet + k]!, deel);
    uit[voet + VOET.y]! += Math.sin(Math.PI * deel) * hoog;
  }
}
