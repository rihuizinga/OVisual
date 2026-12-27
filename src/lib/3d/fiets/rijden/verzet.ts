import type { Rijdbaar } from '../typen';
import { halveBasis, vanaf, vrijeWeg, wielen, type Pose } from './plaats';

const DRAAI_PER_S = 2.4;
const KRUIMEL_M = 0.3;
const KRUIMELS = 80;
/** Vanaf hier kies je zelf een kant. */
export const ZELF = 0.25;
const GRADEN = Math.PI / 180;

export interface Zet {
  sec: number;
  /** Af te leggen weg; negatief is achteruit. */
  weg: number;
  /** Draaiing die de stuuruitslag geeft. */
  draai: number;
  /** Kant waar je heen stuurt, van -1 tot 1. */
  kant: number;
  /** Aan de hand heb je geen ruimte nodig voor je ellebogen. */
  smal: boolean;
}

export interface Uitkomst {
  pose: Pose;
  /** Deel van de gevraagde weg dat gelukt is. */
  gelukt: number;
}

/** Draait om een punt op de fiets, bijvoorbeeld een wiel dat blijft staan. */
function draaiOm(pose: Pose, vooruit: number, draai: number): Pose {
  const punt = vanaf(pose, vooruit);
  const hoek = pose.hoek + draai;
  return { ...pose, ...vanaf({ ...pose, ...punt, hoek }, -vooruit), hoek };
}

function schuif(pose: Pose, weg: number, draai: number): Pose {
  // Het achterwiel volgt; het midden loopt halverwege de bocht mee.
  const gedraaid = draaiOm(pose, -halveBasis(pose), draai);
  return { ...gedraaid, ...vanaf(gedraaid, weg) };
}

/** De pose op hoogte van de weg, of `null` als hij daar niet past. */
function leg(pose: Pose, rijdbaar: Rijdbaar, smal: boolean): Pose | null {
  const past = wielen(pose, rijdbaar, !smal);
  return past && { ...pose, y: (past.voor.hoogte + past.achter.hoogte) / 2 };
}

/** Welke kant biedt de meeste ruimte? Wie zelf stuurt, kiest. */
function ruimsteKant(pose: Pose, kant: number, rijdbaar: Rijdbaar): number {
  if (Math.abs(kant) > ZELF) return Math.sign(kant);
  const ruimte = (richting: number) =>
    [25, 50, 80, 120].reduce((som, graden) => som + vrijeWeg(pose, pose.hoek + richting * graden * GRADEN, 5, rijdbaar), 0);
  return ruimte(1) >= ruimte(-1) ? 1 : -1;
}

/** Onthoudt waar je net reed: daar past de fiets, dus zo kun je altijd terug. */
function maakRijspoor() {
  const spoor: Pose[] = [];
  return {
    onthoud(pose: Pose) {
      const laatste = spoor.at(-1);
      if (laatste && Math.hypot(laatste.x - pose.x, laatste.z - pose.z) < KRUIMEL_M && Math.abs(laatste.hoek - pose.hoek) < 0.3) return;
      spoor.push(pose);
      if (spoor.length > KRUIMELS) spoor.shift();
    },
    terug(pose: Pose, weg: number, rijdbaar: Rijdbaar): Pose {
      const doel = spoor.at(-1);
      if (!doel) return pose;
      const ver = Math.hypot(doel.x - pose.x, doel.z - pose.z) + Math.abs(doel.hoek - pose.hoek) * 0.5;
      const deel = ver > 0 ? Math.min(1, weg / ver) : 1;
      if (deel >= 1) spoor.pop();
      const tussen = {
        ...pose, x: pose.x + (doel.x - pose.x) * deel, z: pose.z + (doel.z - pose.z) * deel,
        hoek: pose.hoek + (doel.hoek - pose.hoek) * deel,
      };
      return leg(tussen, rijdbaar, true) ?? (wielen(doel, rijdbaar) ? doel : pose);
    },
    wis: () => void (spoor.length = 0),
  };
}

/** Schuift langs een rand door een beetje weg te draaien. */
function glijd(pose: Pose, { weg, draai, kant, smal }: Zet, grens: number, rijdbaar: Rijdbaar): Pose | null {
  const eerst = Math.sign(draai) || 1;
  for (const deel of [0.35, 0.7, 1]) {
    // Lopend omkeren op een smalle stoep: dan nooit de andere kant op.
    for (const richting of smal && Math.abs(kant) > ZELF ? [eerst] : [eerst, -eerst]) {
      const langs = leg(schuif(pose, weg * 0.8, richting * deel * grens), rijdbaar, true);
      if (langs) return langs;
    }
  }
  return null;
}

/** Verplaatst de fiets zonder ooit van de weg te raken: schuift langs randen, draait weg van een muur en kan altijd terug. */
export function maakVerzetter() {
  const rijspoor = maakRijspoor();
  /** Eenmaal gekozen draait hij dezelfde kant op, anders sta je te schudden. */
  let uitwijk = 0;

  function draaiWeg(pose: Pose, kant: number, grens: number, rijdbaar: Rijdbaar): Pose | null {
    uitwijk ||= ruimsteKant(pose, kant, rijdbaar);
    for (const richting of [uitwijk, -uitwijk]) {
      for (const steun of [halveBasis(pose), 0, -halveBasis(pose)]) {
        const gedraaid = leg(draaiOm(pose, steun, richting * grens), rijdbaar, true);
        if (!gedraaid) continue;
        uitwijk = richting;
        return gedraaid;
      }
    }
    return null;
  }

  return {
    zet(pose: Pose, zet: Zet, rijdbaar: Rijdbaar): Uitkomst {
      const { sec, weg, draai, kant, smal } = zet;
      const recht = leg(schuif(pose, weg, draai), rijdbaar, smal || weg < 0);
      if (weg < 0) {
        uitwijk = 0;
        return { pose: recht ?? rijspoor.terug(pose, -weg, rijdbaar), gelukt: 1 };
      }
      const grens = DRAAI_PER_S * sec;
      const vrij = recht ?? glijd(pose, zet, grens, rijdbaar);
      if (recht) uitwijk = 0;
      if (vrij) {
        rijspoor.onthoud(vrij);
        return { pose: vrij, gelukt: recht ? 1 : 0.8 };
      }
      return { pose: draaiWeg(pose, kant, grens, rijdbaar) ?? rijspoor.terug(pose, 0.5 * sec, rijdbaar), gelukt: 0 };
    },
    wis() {
      rijspoor.wis();
      uitwijk = 0;
    },
  };
}
