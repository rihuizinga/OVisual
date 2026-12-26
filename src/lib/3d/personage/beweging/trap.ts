import type { Stand } from '../../wereld/typen';
import { HEUP } from '../vorm/skelet';
import { POSE, VOET, type Pose } from './pose';
import { matig, type Aard } from './aard';
import { schrede, staandeel, type Treden } from './gang';

/** De trap waar iemand op loopt of vlakbij is. */
export interface Trap {
  /** Hoogte van het blad op deze plek in de wereld; naast de trap de vloer daar. */
  hoogte: (x: number, z: number) => number;
  /** Hoogte en diepte van één trede, in meters. */
  optrede: number;
  aantrede: number;
}

/** Vanaf hier neemt iemand twee treden tegelijk, in meters per seconde. */
const TWEE_TEGELIJK = 1.15;
/** Plek van het lijf op een trede, van rand (0) tot rand (1), als de voet eronder midden op het blad staat. */
const MIDDEN = { omhoog: 0.3, omlaag: 0.68 } as const;
const STEIL = 0.12;

export function maakTraploop() {
  return {
    pas: 0,
    /** Hoe ver iemand zijn eigen gang gaat; op een trap 0. */
    vrij: 1,
    trap: null as Trap | null,
    /** Wereldhoogte van de voeten, en of ze al bekend zijn. */
    staat: new Float64Array([NaN, NaN]),
    komt: new Float64Array(2),
    stond: [true, true],
  };
}
export type Traploop = ReturnType<typeof maakTraploop>;

const hier = { x: 0, y: 0, z: 0, hoek: 0, schaal: 1, trap: null as Trap | null };
const hoogte = (x: number, z: number) => {
  const { schaal, hoek } = hier;
  const c = Math.cos(hoek);
  const s = Math.sin(hoek);
  return (hier.trap!.hoogte(hier.x + (c * x - s * z) * schaal, hier.z + (s * x + c * z) * schaal) - hier.y) / schaal;
};
const treden: Treden = { pas: 1, hoogte, staat: new Float32Array(2), komt: new Float32Array(2) };

const rest = (x: number, deel: number) => x - Math.round(x / deel) * deel;

/** Zet de pas gelijk aan de treden; geeft de nieuwe fase terug. */
export function volgTraploop(
  t: Traploop,
  h: Stand & { trap?: Trap },
  fase: number,
  snelheid: number,
  helling: number,
  schaal: number,
  sec: number,
  aard: Aard,
) {
  t.trap = h.trap ?? null;
  const los = t.trap || Math.abs(helling) > STEIL ? 0 : 1;
  t.vrij += (los - t.vrij) * (1 - Math.exp(-sec * 6));
  const gewoon = schrede(snelheid) * matig(aard, t.vrij).pas;
  if (!t.trap) {
    t.pas = gewoon;
    t.staat.fill(NaN);
    return (fase + (snelheid / gewoon) * sec) % 1;
  }
  const { optrede, aantrede } = t.trap;
  const opTrap = Math.abs(helling) > STEIL;
  const tegelijk = snelheid * schaal > TWEE_TEGELIJK ? 2 : 1;
  const doel = opTrap ? (2 * tegelijk * aantrede) / schaal : gewoon;
  if (t.pas === 0) t.pas = gewoon;
  t.pas += (doel - t.pas) * (1 - Math.exp(-sec * 7));
  const nieuw = fase + (snelheid / t.pas) * sec;
  if (!opTrap) return nieuw % 1;
  // Waar het lijf op de trede is, zegt waar in de pas je hoort te zijn.
  const op = helling > 0;
  const deel = (h.y - t.trap.hoogte(h.x, h.z)) / optrede;
  const hoort = staandeel(snelheid) / 2 + ((op ? 1 : -1) * (deel - (op ? MIDDEN.omhoog : MIDDEN.omlaag))) / (2 * tegelijk);
  return (nieuw + rest(hoort - nieuw, 1 / (2 * tegelijk)) * (1 - Math.exp(-sec * 5)) + 1) % 1;
}

/** De treden gezien vanuit het lijf, of null als er geen trap is. Alleen geldig voor de persoon van dit moment. */
export function zoekTreden(t: Traploop, h: Stand, fase: number, snelheid: number, schaal: number): Treden | null {
  if (!t.trap) return null;
  Object.assign(hier, { x: h.x, y: h.y, z: h.z, hoek: h.hoek, schaal, trap: t.trap });
  treden.pas = t.pas;
  const grond = staandeel(snelheid);
  for (let kant = 0; kant < 2; kant++) {
    const eigen = (fase + kant * 0.5) % 1;
    const staat = eigen < grond;
    if (Number.isNaN(t.staat[kant]!)) {
      const plek = staat ? (eigen / grond - 0.5) * t.pas * grond : 0;
      t.staat[kant] = h.y + hoogte((kant === 0 ? -1 : 1) * 0.09, plek) * schaal;
    } else if (staat && !t.stond[kant]) t.staat[kant] = t.komt[kant]!;
    t.stond[kant] = staat;
    treden.staat[kant] = (t.staat[kant]! - h.y) / schaal;
  }
  return treden;
}

/** Wie op een trap stilstaat, zet de voeten op de trede in plaats van op de schuine lijn. */
export function staOpTreden(p: Pose, h: Stand & { trap?: Trap }, schaal: number) {
  if (!h.trap) return;
  Object.assign(hier, { x: h.x, y: h.y, z: h.z, hoek: h.hoek, schaal, trap: h.trap });
  const links = hoogte(-HEUP[0], p[POSE.voetL + VOET.z]!);
  const rechts = hoogte(HEUP[0], p[POSE.voetR + VOET.z]!);
  p[POSE.voetL + VOET.y]! += links;
  p[POSE.voetR + VOET.y]! += rechts;
  p[POSE.bekkenY]! += Math.min(links, rechts);
}

/** Wereldhoogte van de vloer onder links (0) of rechts (1), voor de schaduw onder de voet. */
export function vloerOnder(t: Traploop, h: Stand & { trap?: Trap }, kant: 0 | 1, loopt: boolean): number {
  if (!h.trap) return h.y;
  return loopt ? (t.stond[kant] ? t.staat[kant]! : t.komt[kant]!) : h.trap.hoogte(h.x, h.z);
}

/** Onthoudt waar de voeten gaan landen, voor het volgende beeld. */
export function onthoudTreden(t: Traploop, h: Stand, schaal: number) {
  for (let kant = 0; kant < 2; kant++) t.komt[kant] = h.y + treden.komt[kant]! * schaal;
}
