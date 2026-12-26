import type { Plattegrond } from '@/services/ov/types';
import type { maakProjectie } from '../../spoor/wereld';
import type { Vloer } from '../../wereld/typen';
import type { Werk } from '../werk';
import { hoogteVanSpoor } from './hoogte';
import { maakSpoorruimte, SPOORRUIMTE_M } from './spoorruimte';
import { maakStroken, verdicht, type Punt3 } from './stroken';
import { isTrein, perronniveauVan } from './vloerenVanPlattegrond';

/** Zo begint de naam van een oversteek over de trambaan. Rijden er trams, dan moet je hier wachten; sta er nooit stil. */
export const TRAMOVERSTEEK = 'tramoversteek:';

/** Zoveel paden per hapje. */
const HAP = 20;
const OVERSTEEK_M = 3;
/** Een pad over het spoor is smaller; de kaart kent geen breedte. */
const TRAMPAD_M = 2;
/** Langer dan dit is geen oversteken meer, maar over de trambaan lopen. */
const MAX_TRAM_M = 12;
const MAX_TRAM_SAMEN_M = 20;

type Vraag = (x: number, z: number) => boolean;

export interface Overweg {
  plattegrond: Plattegrond;
  naar: ReturnType<typeof maakProjectie>;
  y: number;
  binnen: Vraag;
  opRijbaan: Vraag;
  opTram: Vraag;
  /** Water, treinspoor en snelweg. */
  dicht: Vraag;
}

/** Een stuk looppad over de weg, met één punt speling aan beide kanten. */
interface Reeks {
  punten: Punt3[];
  /** Begin en eind van het hele pad, als dat nog midden op de weg ligt; daar sluit misschien een ander pad aan. */
  open: string[];
}

const lengte = (lijn: readonly Punt3[]) =>
  lijn.slice(1).reduce((som, [x, , z], i) => som + Math.hypot(x - lijn[i]![0], z - lijn[i]![2]), 0);
const naam = ([x, , z]: Punt3) => `${x.toFixed(2)}/${z.toFixed(2)}`;

function zoekReeksen(lijn: readonly Punt3[], op: Vraag): Reeks[] {
  const uit: Reeks[] = [];
  let van = -1;
  for (let i = 0; i <= lijn.length; i++) {
    const erop = i < lijn.length && op(lijn[i]![0], lijn[i]![2]);
    if (erop && van < 0) van = i;
    if (erop || van < 0) continue;
    const open = [...(van === 0 ? [naam(lijn[0]!)] : []), ...(i === lijn.length ? [naam(lijn.at(-1)!)] : [])];
    uit.push({ punten: lijn.slice(Math.max(0, van - 1), i + 1), open });
    van = -1;
  }
  return uit.filter(({ punten }) => punten.length > 1);
}

/** Korte stukken over de trambaan die samen van de ene naar de andere kant gaan. */
function echteOversteken(reeksen: Reeks[]): Reeks[] {
  const kort = reeksen.filter(({ punten }) => lengte(punten) <= MAX_TRAM_M + 2);
  const over = new Set(kort);
  return kort.flatMap((begin) => {
    if (!over.delete(begin)) return [];
    const groep = [begin];
    for (const reeks of groep) {
      for (const ander of over) {
        if (!ander.open.some((punt) => reeks.open.includes(punt))) continue;
        over.delete(ander);
        groep.push(ander);
      }
    }
    const kanten = groep.reduce((som, { open }) => som + 2 - open.length, 0);
    const meters = groep.reduce((som, { punten }) => som + lengte(punten), 0);
    return kanten >= 2 && meters <= MAX_TRAM_SAMEN_M ? groep : [];
  });
}

/** Dicht waar een trein op straathoogte rijdt. */
function maakTreinvraag(plattegrond: Plattegrond, naar: Overweg['naar'], y: number): Vraag {
  if (Math.abs(hoogteVanSpoor(perronniveauVan(plattegrond)) - y) > 3) return () => false;
  const ruimte = maakSpoorruimte(plattegrond.sporen.filter(isTrein).map(({ lijn }) => lijn.map(naar)));
  return (x, z) => ruimte.tot(x, z) < SPOORRUIMTE_M;
}

/** In hapjes: oversteekplaatsen waar de kaart echt een looppad over de weg of de trambaan kent. Over treinspoor nooit. */
export function* werkOversteken({ plattegrond, naar, y, binnen, opRijbaan, opTram, dicht }: Overweg): Werk<Vloer[]> {
  const opStraat = (plattegrond.paden ?? []).filter(({ soort, punten }) => soort === 'pad' && punten.every(([, , niveau]) => niveau === 0));
  const lijnen = opStraat.map(({ punten }) => verdicht(punten.map(([lat, lng]): Punt3 => {
    const [x, z] = naar([lat, lng]);
    return [x, y, z];
  })));
  const opTrein = maakTreinvraag(plattegrond, naar, y);
  const verboden: Vraag = (x, z) => dicht(x, z) || opTrein(x, z);
  function* zoek(op: Vraag): Werk<Reeks[]> {
    const uit: Reeks[] = [];
    for (const [i, lijn] of lijnen.entries()) {
      if (i % HAP === 0) yield;
      uit.push(...zoekReeksen(lijn, (x, z) => binnen(x, z) && op(x, z)));
    }
    return uit;
  }
  function* leg(reeksen: readonly Reeks[], soort: string, breedte: number, nietOp: Vraag): Werk<Vloer[]> {
    const uit: Vloer[] = [];
    for (const [i, { punten }] of reeksen.entries()) {
      yield;
      uit.push(...maakStroken(punten, { id: `${soort}${i}`, soort: 'straat', breedte, overlap: 0.3, verboden: nietOp }));
    }
    return uit;
  }
  const overWeg = yield* leg(yield* zoek(opRijbaan), 'oversteek:', OVERSTEEK_M, (x, z) => verboden(x, z) || opTram(x, z));
  return [...overWeg, ...(yield* leg(echteOversteken(yield* zoek(opTram)), TRAMOVERSTEEK, TRAMPAD_M, verboden))];
}
