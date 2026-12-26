import type { Navigatie, Plaats, Vloer } from '../../wereld/typen';
import { isLiftstuk, type Loper } from './loper';

/** Wat een loper van een lift moet weten; de vloeren in de schacht heten `lift:<id>:<niveau>`. */
export interface Lift {
  id: string;
  /** Hoogte van elke verdieping. */
  niveaus: readonly number[];
  roep: (niveau: number) => void;
  open: (niveau: number) => boolean;
  /** Hoogte van de cabinevloer. */
  hoogte: () => number;
}

export interface Liftrit {
  lift: Lift;
  /** Niveaus van instappen en uitstappen. */
  van: number;
  naar: number;
  fase: 'heen' | 'wachten' | 'instappen' | 'rijden' | 'uitstappen';
  route: readonly Plaats[];
  /** Punt van de route recht voor de deur, en het punt op de verdieping waar je uitstapt. */
  halte: number;
  uit: number;
  /** Waar je wacht, of waar je in de cabine staat. */
  plek: Plaats;
  /** Seconden gewacht, seconden sinds de deur hier voor het laatst open was, en seconden sinds de laatste oproep. */
  gewacht: number;
  dicht: number;
  geroepen: number;
  /** Seconden dat je bij een open deur wacht op iemand die uit de cabine komt. */
  voorgelaten: number;
}

/** Zo ver voor de deuropening sta je niemand in de weg. */
const VOOR_DEUR_M = 0.6;
const NADER_M = 6;
/** In de cabine: opzij en van de deur af. */
const STAANPLEKKEN = [[0.38, 0.35], [-0.38, 0.35], [0.38, -0.35], [-0.38, -0.35]] as const;

export const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);
export const isSchacht = (vloer: Vloer | null) => vloer?.soort === 'lift' || vloer?.soort === 'deur';

const midden = ({ vlak }: Vloer, y: number): Plaats =>
  ({ x: vlak.reduce((som, [x]) => som + x, 0) / vlak.length, y, z: vlak.reduce((som, [, z]) => som + z, 0) / vlak.length });

/** De lift en het niveau onder deze plek. Voor wie zelf stuurt: staat `lift.open(niveau)` op onwaar, dan volg je `lift.hoogte()`. */
export function liftBij(navigatie: Navigatie, liften: readonly Lift[], plek: Plaats): { lift: Lift; niveau: number; vloer: Vloer } | null {
  const vloer = navigatie.vloerBij(plek);
  if (vloer?.soort !== 'lift') return null;
  const [, id, niveau] = /^lift:(.+):(\d+)$/.exec(vloer.id) ?? [];
  const lift = liften.find((een) => een.id === id);
  return lift ? { lift, niveau: Number(niveau), vloer } : null;
}

/** Plek opzij en verder langs de lijn van `van` naar `naar`. */
export function naast(navigatie: Navigatie, van: Plaats, naar: Plaats, basis: Plaats, [opzij, verder]: readonly [number, number]): Plaats {
  const lang = ver(van, naar) || 1;
  const [dx, dz] = [(naar.x - van.x) / lang, (naar.z - van.z) / lang];
  return navigatie.stap(basis, dx * verder - dz * opzij, dz * verder + dx * opzij);
}

export function staanplek(navigatie: Navigatie, vloer: Vloer, buiten: Plaats, bezet: readonly Plaats[]): Plaats {
  const hart = midden(vloer, buiten.y);
  const plekken = STAANPLEKKEN.map((plek) => naast(navigatie, buiten, hart, hart, plek));
  const kansen = plekken.filter((plek) => navigatie.vloerBij(plek) === vloer);
  return kansen.find((plek) => bezet.every((ander) => ver(ander, plek) > 0.5)) ?? hart;
}

/** Zoekt langs de route terug waar je recht voor de deur staat, buiten de opening. */
function voorDeur(navigatie: Navigatie, loper: Loper, eind: number): { bij: number; plek: Plaats } | null {
  const punten = [loper.plek, ...loper.route.slice(loper.volgende, eind + 1)];
  let buiten = 0;
  for (let i = punten.length - 1; i > 0; i--) {
    const [van, naar] = [punten[i]!, punten[i - 1]!];
    const lang = ver(van, naar);
    for (let s = 0; s < lang; s += 0.1) {
      const plek = { x: van.x + ((naar.x - van.x) * s) / lang, y: van.y, z: van.z + ((naar.z - van.z) * s) / lang };
      if (buiten === 0 && isSchacht(navigatie.vloerBij(plek))) continue;
      buiten += 0.1;
      if (buiten > VOOR_DEUR_M) return { bij: loper.volgende + i - 1, plek };
    }
  }
  return buiten > 0 ? { bij: loper.volgende, plek: loper.plek } : null;
}

/** Is er dichtbij een lift op de route? Dan komt er een punt voor de deur bij om te wachten. */
export function planRit(navigatie: Navigatie, loper: Loper, liften: readonly Lift[]): Liftrit | null {
  const eind = Math.min(loper.route.length, loper.volgende + 12);
  let uit = loper.volgende;
  while (uit < eind && !isLiftstuk(loper.route, uit)) uit++;
  const [erin, eruit] = [loper.route[uit - 1], loper.route[uit]];
  if (!erin || !eruit || ver(loper.plek, erin) > NADER_M || Math.abs(loper.plek.y - erin.y) > 1) return null;
  const [van, naar] = [liftBij(navigatie, liften, erin), liftBij(navigatie, liften, eruit)];
  if (!van || van.lift !== naar?.lift) return null;
  const rit = { lift: van.lift, van: van.niveau, naar: naar.niveau, gewacht: 0, dicht: 0, geroepen: Infinity, voorgelaten: 0 };
  const halte = liftBij(navigatie, liften, loper.plek)?.lift === van.lift ? null : voorDeur(navigatie, loper, uit - 1);
  // Wie al in de cabine staat, hoeft niet te wachten.
  if (!halte) return { ...rit, fase: 'instappen', route: loper.route, halte: uit - 1, uit, plek: loper.plek };
  loper.route = [...loper.route.slice(0, halte.bij), halte.plek, ...loper.route.slice(halte.bij)];
  return { ...rit, fase: 'heen', route: loper.route, halte: halte.bij, uit: uit + 1, plek: halte.plek };
}
