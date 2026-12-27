import type { Toeval } from '@/lib/rekenen/toeval';
import { beginRoute } from '../navigatie';
import { looptempo } from '../personage/beweging/aard';
import { STANDAARD } from '../personage/uiterlijk';
import type { Stand } from '../wereld/typen';
import type { Kleerkast, Voorkomen } from './kleerkast';
import { maakPlan } from './plannen';
import type { Reisdoel, Reiziger } from './typen';

/** Een vaste plaats in de tekening; wie daar loopt, wisselt. */
export function maakReiziger(nr: number): Reiziger {
  const plek = { x: 0, y: 0, z: 0 };
  return {
    nr, aanwezig: false, wie: -1, reisdoel: 'is er even', haast: false, aandacht: null, bijZich: null,
    uiterlijk: STANDAARD, loper: beginRoute(plek, [plek]), tempo: 1.3,
    staatOpRoltrap: true, metLift: false, stap: null, fase: 'is er', nog: 0, zit: 0, gebaar: 'staan', gebaarNog: 0, blikNog: 0,
    plan: [], spoor: '', naar: null, rit: null, zwart: null, mislukt: 0, omweg: false, thuis: plek,
    gezelschap: null, kruimels: [], vorige: plek, dichtst: Infinity, haaltIn: false, kwijt: 0, achterstand: 0, stapSec: 0,
    houding: { ...plek, hoek: 0, gebaar: 'staan', snelheid: 0 }, inDeWeg: false,
  };
}

interface Rol {
  reisdoel: Reisdoel;
  spoor: string;
  /** Loopt met iemand mee, eventueel als kind. */
  mee?: 'vriend' | 'kind';
  /** Heeft anderen bij zich. */
  metAnderen: boolean;
}

/** Wie haast heeft, sleept vaak een koffer mee; wie met een stok loopt, is alleen. */
function kiesVoorkomen({ mee, metAnderen }: Rol, haast: boolean, toeval: Toeval): Voorkomen {
  if (mee === 'kind') return 'kind';
  const worp = toeval();
  if (haast) return worp < 0.5 ? 'koffer' : 'gewoon';
  if (worp < 0.04 && !metAnderen && !mee) return 'stok';
  return worp > 0.93 ? 'koffer' : 'gewoon';
}

/** Iemand nieuw op deze plek, met eigen kleren, tempo en plannen. */
export function wordReiziger(r: Reiziger, plek: Stand, rol: Rol, kleerkast: Kleerkast, toeval: Toeval) {
  const haast = !rol.metAnderen && !rol.mee && toeval() < 0.1;
  const uiterlijk = kleerkast.pak(kiesVoorkomen(rol, haast, toeval));
  const { x, y, z, hoek } = plek;
  const tempo = haast ? looptempo(uiterlijk) * 1.6 : looptempo(uiterlijk) * (rol.metAnderen || rol.mee ? 0.9 : 1);
  Object.assign(r, maakReiziger(r.nr), {
    aanwezig: true, wie: Math.floor(toeval() * 1e9), reisdoel: rol.reisdoel, haast, uiterlijk, tempo, spoor: rol.spoor, thuis: { x, y, z },
    loper: beginRoute({ x, y, z }, [{ x, y, z }], tempo, hoek),
    staatOpRoltrap: !haast && (rol.metAnderen || rol.mee !== undefined || toeval() < 0.7),
    metLift: uiterlijk.accessoires.stok,
    plan: maakPlan(rol.reisdoel, haast, toeval),
    blikNog: toeval() * 4,
    houding: { x, y, z, hoek, gebaar: 'staan', snelheid: 0 },
  });
}
