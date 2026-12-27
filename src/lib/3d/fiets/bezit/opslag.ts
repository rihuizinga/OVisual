import type { Stand } from '../../wereld/typen';
import type { Fietstype } from '../typen';
import { FIETSSOORTEN } from '../vorm/soorten';

/** Je eigen fiets en je huurfiets worden los van elkaar onthouden. */
const SLEUTELS = { eigen: 'ovisual.fiets', huur: 'ovisual.huurfiets' } as const;
type Welke = keyof typeof SLEUTELS;
const VERSIE = 1;

/** Waar een fiets staat: in een rek, of ergens op straat. Meters gelden rond dit station. */
export type Fietsplaats = { station: string; rek: string } | { station: string; stand: Stand };

export interface Fietsgeheugen {
  type: Fietstype;
  kleur: string;
  opSlot: boolean;
  plaats: Fietsplaats;
  /** Bij een huurfiets: sinds wanneer (milliseconden) en waar je hem haalde. */
  huur?: { sinds: number; waar: string };
}

export type Opslag = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const isTekst = (waarde: unknown): waarde is string => typeof waarde === 'string' && waarde.length > 0 && waarde.length < 60;
const isObject = (waarde: unknown): waarde is Record<string, unknown> => typeof waarde === 'object' && waarde !== null;

function leesStand(waarde: unknown): Stand | null {
  if (!isObject(waarde)) return null;
  const [x, y, z, hoek] = [waarde.x, waarde.y, waarde.z, waarde.hoek].map(Number) as [number, number, number, number];
  return [x, y, z, hoek].every((getal) => Number.isFinite(getal) && Math.abs(getal) < 20_000) ? { x, y, z, hoek } : null;
}

function leesPlaats(waarde: unknown): Fietsplaats | null {
  if (!isObject(waarde) || !isTekst(waarde.station)) return null;
  if (isTekst(waarde.rek)) return { station: waarde.station, rek: waarde.rek };
  const stand = leesStand(waarde.stand);
  return stand && { station: waarde.station, stand };
}

function leesHuur(waarde: unknown): Pick<Fietsgeheugen, 'huur'> {
  if (!isObject(waarde) || !isTekst(waarde.waar) || typeof waarde.sinds !== 'number' || !Number.isFinite(waarde.sinds)) return {};
  return { huur: { sinds: waarde.sinds, waar: waarde.waar } };
}

/** Leest waar je fiets staat. Is het geheugen kapot of van een andere versie, dan is het antwoord `null` en begin je opnieuw. */
export function leesFiets(opslag: Opslag | null = veiligeOpslag(), welke: Welke = 'eigen'): Fietsgeheugen | null {
  try {
    const ruw: unknown = JSON.parse(opslag?.getItem(SLEUTELS[welke]) ?? 'null');
    if (!isObject(ruw) || ruw.versie !== VERSIE) return null;
    const plaats = leesPlaats(ruw.plaats);
    if (!plaats || !isTekst(ruw.type) || !Object.hasOwn(FIETSSOORTEN, ruw.type)) return null;
    if (typeof ruw.kleur !== 'string' || !/^#[0-9a-f]{6}$/i.test(ruw.kleur)) return null;
    return { type: ruw.type as Fietstype, kleur: ruw.kleur, opSlot: ruw.opSlot === true, plaats, ...leesHuur(ruw.huur) };
  } catch {
    return null;
  }
}

export function bewaarFiets(fiets: Fietsgeheugen, opslag: Opslag | null = veiligeOpslag(), welke: Welke = 'eigen') {
  try {
    opslag?.setItem(SLEUTELS[welke], JSON.stringify({ versie: VERSIE, ...fiets }));
  } catch {
    // Vol of geblokkeerd geheugen: dan onthouden we het alleen tot je de pagina sluit.
  }
}

/** Na het inleveren is er niets meer om te onthouden. */
export function vergeetFiets(opslag: Opslag | null = veiligeOpslag(), welke: Welke = 'eigen') {
  try {
    opslag?.removeItem(SLEUTELS[welke]);
  } catch {
    // Geblokkeerd geheugen: daar stond dan ook niets in.
  }
}

/** In een privévenster kan alleen al het opvragen van het geheugen misgaan. */
function veiligeOpslag(): Opslag | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
