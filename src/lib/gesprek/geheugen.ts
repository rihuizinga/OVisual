import type { Stand } from './motor';

const VERSIE = 1;
const SLEUTEL = 'ovisual-gesprekken';
const MENSEN = 60;
const GEHAD = 300;

/** Wat je van iemand onthoudt: waar het over ging, waar jullie bleven en wat je zelf zei. */
export interface Ontmoeting {
  gesprek: string;
  knoop: string;
  klaar: boolean;
  gezegd: string[];
  afgerond: string[];
  wanneer: number;
}

export interface Geheugen {
  versie: typeof VERSIE;
  mensen: Record<string, Ontmoeting>;
  /** Alle gesprekken die je ooit begon, oudste eerst. */
  gehad: string[];
}

export const leegGeheugen = (): Geheugen => ({ versie: VERSIE, mensen: {}, gehad: [] });

/** Voeg na elke stap de stand toe. Geeft een nieuw geheugen; de oudste ontmoetingen vallen eraf. */
export function onthoud(geheugen: Geheugen, stand: Stand, nu = Date.now()): Geheugen {
  const { gesprek, persoon, knoop, klaar, gezegd } = stand;
  const eerder = geheugen.mensen[persoon.id];
  const af = klaar === 'einde';
  const afgerond = [...new Set([...(eerder?.afgerond ?? []), ...(af ? [gesprek.id, `${gesprek.id}/${knoop}`] : [])])];
  const nieuw: Ontmoeting = { gesprek: gesprek.id, knoop, klaar: af, gezegd: gezegd.slice(-3), afgerond, wanneer: nu };
  const mensen = Object.entries({ ...geheugen.mensen, [persoon.id]: nieuw }).sort(([, a], [, b]) => b.wanneer - a.wanneer);
  return {
    versie: VERSIE,
    mensen: Object.fromEntries(mensen.slice(0, MENSEN)),
    gehad: [...geheugen.gehad.filter((id) => id !== gesprek.id), gesprek.id].slice(-GEHAD),
  };
}

type Opslag = Pick<Storage, 'getItem' | 'setItem'>;

const teksten = (waarde: unknown): waarde is string[] => Array.isArray(waarde) && waarde.every((deel) => typeof deel === 'string');

function isOntmoeting(waarde: unknown): waarde is Ontmoeting {
  const o = waarde as Partial<Ontmoeting> | null;
  return typeof o?.gesprek === 'string' && typeof o.knoop === 'string' && typeof o.wanneer === 'number'
    && typeof o.klaar === 'boolean' && teksten(o.gezegd) && teksten(o.afgerond);
}

/** Leest het geheugen; bij een andere versie of kapotte gegevens begin je met een leeg geheugen. */
export function laadGeheugen(opslag?: Opslag): Geheugen {
  try {
    const ruw = JSON.parse((opslag ?? localStorage).getItem(SLEUTEL) ?? 'null') as Partial<Geheugen> | null;
    if (ruw?.versie !== VERSIE || !teksten(ruw.gehad) || typeof ruw.mensen !== 'object') return leegGeheugen();
    const mensen = Object.entries(ruw.mensen ?? {}).filter(([, ontmoeting]) => isOntmoeting(ontmoeting));
    return { versie: VERSIE, gehad: ruw.gehad, mensen: Object.fromEntries(mensen) };
  } catch {
    return leegGeheugen();
  }
}

/** Een vol of geblokkeerd geheugen mag een gesprek niet stoppen. */
export function bewaarGeheugen(geheugen: Geheugen, opslag?: Opslag): void {
  try {
    (opslag ?? localStorage).setItem(SLEUTEL, JSON.stringify(geheugen));
  } catch {
    // Dan onthouden we het alleen zolang de app open is.
  }
}
