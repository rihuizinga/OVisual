import type { Plaats } from '../../wereld/typen';

/** `in` is het station in, `uit` is naar buiten. */
export type Kant = 'in' | 'uit';

/** Wie door een poortje gaat. We lezen steeds waar diegene nu is. */
export interface Ganger {
  plek: Plaats;
}

/** Plek ten opzichte van het poortje, in meters: `diep` loopt van buiten naar binnen. */
export interface Ligging {
  diep: number;
  opzij: number;
}

/** Pas als de deurtjes ver genoeg open zijn, loop je door. */
const OPEN_S = 0.35;
/** Komt er niemand, dan gaat het poortje na zo lang weer dicht. */
const WACHT_S = 7;
/** Tussen twee mensen gaan de deurtjes eerst weer dicht. */
const TUSSEN_S = 0.6;

interface Beurt {
  wie: Ganger;
  kant: Kant;
  sec: number;
  binnen: boolean;
}

interface Poortvorm {
  /** Kanten die je op mag; twee bij een poortje dat beide kanten op werkt. */
  mag: readonly Kant[];
  /** Halve diepte en halve breedte van de doorgang. */
  half: readonly [diep: number, breed: number];
  /** Waar iemand is ten opzichte van het poortje, of null op een andere verdieping. */
  ligging: (plek: Plaats) => Ligging | null;
}

/**
 * Wie er door één poortje mag. Eén mens tegelijk, op volgorde van vragen. Het gaat nooit dicht zolang er iemand tussen staat,
 * en wie er toch in terechtkomt kan er altijd uit.
 */
export function maakPoortstand({ mag, half, ligging }: Poortvorm) {
  let beurt: Beurt | null = null;
  let rust = 0;
  let klem = false;
  const rij: Pick<Beurt, 'wie' | 'kant'>[] = [];
  const erin = ({ plek }: Ganger) => {
    const hier = ligging(plek);
    return hier !== null && Math.abs(hier.diep) < half[0] && Math.abs(hier.opzij) < half[1];
  };
  const stop = () => {
    [beurt, rust] = [null, TUSSEN_S];
  };
  const volgende = () => {
    const eerst = rust <= 0 && !klem && !beurt && rij.shift();
    if (eerst) beurt = { ...eerst, sec: 0, binnen: false };
  };
  return {
    mag,
    ligging,
    /** Van welke kant iemand komt. */
    kantVan: ({ plek }: Ganger): Kant => ((ligging(plek)?.diep ?? -1) < 0 ? 'in' : 'uit'),
    /** Vraagt een beurt aan. Geeft false als het poortje die kant niet op werkt. */
    vraag(wie: Ganger, kant: Kant): boolean {
      if (!mag.includes(kant)) return false;
      if (beurt?.wie === wie && beurt.kant === kant) beurt.sec = Math.min(beurt.sec, OPEN_S);
      else if (!rij.some((een) => een.wie === wie)) rij.push({ wie, kant });
      volgende();
      return true;
    },
    /** Diegene is erdoor, of ziet ervan af. */
    klaar(wie: Ganger) {
      const plek = rij.findIndex((een) => een.wie === wie);
      if (plek >= 0) rij.splice(plek, 1);
      if (beurt?.wie === wie) stop();
    },
    /** Mag je er nu doorheen lopen? */
    open: () => klem || (beurt !== null && beurt.sec >= OPEN_S),
    /** Horen de deurtjes open te staan? */
    deurOpen: () => klem || beurt !== null,
    beurt: (): Readonly<Pick<Beurt, 'wie' | 'kant'>> | null => beurt,
    ververs(sec: number, ik: Ganger) {
      // Liep er iemand met jou mee naar binnen die nog aan de beurt moet komen, dan blijft het ook voor diegene open.
      klem = erin(ik) || rij.some(({ wie }) => erin(wie));
      rust = Math.max(0, rust - sec);
      if (beurt) {
        const nu = erin(beurt.wie);
        if (nu) beurt.binnen = true;
        beurt.sec += sec;
        if (!nu && (beurt.binnen || beurt.sec > WACHT_S)) stop();
      }
      volgende();
    },
  };
}

export type Poortstand = ReturnType<typeof maakPoortstand>;
