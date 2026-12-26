import type { Uiterlijk } from '@/lib/3d/personage/uiterlijk';
import type { Kleurkeuze } from '@/lib/3d/personage/kleuren';

export interface Optie {
  naam: string;
  /** Alleen bij een groep met kleuren; `null` is "geen". */
  kleur?: string | null;
  gekozen: (u: Uiterlijk) => boolean;
  kies: (u: Uiterlijk) => Uiterlijk;
}

export interface Keuzegroep {
  titel: string;
  opties: Optie[];
  metKleuren: boolean;
  /** Past deze keuze bij wat je al koos? Zonder haar valt er geen haarkleur te kiezen. */
  telt: (u: Uiterlijk) => boolean;
}

export type Lees<T> = (u: Uiterlijk) => T;
export type Zet<T> = (u: Uiterlijk, waarde: T) => void;

const altijd: Keuzegroep['telt'] = () => true;

/** Past een kopie aan; het vorige uiterlijk blijft zoals het was. */
const met =
  <T>(zet: Zet<T>, waarde: T) =>
  (u: Uiterlijk) => {
    const nieuw = structuredClone(u);
    zet(nieuw, waarde);
    return nieuw;
  };

export function vorm<T extends string>(
  titel: string,
  namen: Partial<Record<T, string>>,
  lees: Lees<T>,
  zet: Zet<T>,
  telt = altijd,
): Keuzegroep {
  const opties = (Object.entries(namen) as [T, string][]).map(
    ([waarde, naam]): Optie => ({ naam, gekozen: (u) => lees(u) === waarde, kies: met(zet, waarde) }),
  );
  return { titel, opties, metKleuren: false, telt };
}

export function kleur(
  titel: string,
  lijst: readonly Kleurkeuze[],
  lees: Lees<string | null>,
  zet: Zet<string>,
  telt = altijd,
): Keuzegroep {
  const opties = lijst.map(
    (keuze): Optie => ({ ...keuze, gekozen: (u) => lees(u) === keuze.kleur, kies: met(zet, keuze.kleur) }),
  );
  return { titel, opties, metKleuren: true, telt };
}

/** Kleuren met vooraan de keuze om het weg te laten. */
export function kleurOfGeen(
  titel: string,
  lijst: readonly Kleurkeuze[],
  lees: Lees<string | null>,
  zet: Zet<string | null>,
  telt = altijd,
): Keuzegroep {
  const geen: Optie = { naam: 'Geen', kleur: null, gekozen: (u) => lees(u) === null, kies: met(zet, null) };
  const groep = kleur(titel, lijst, lees, zet, telt);
  return { ...groep, opties: [geen, ...groep.opties] };
}

/** Een maat in een paar stappen. De dichtstbijzijnde stap geldt als gekozen. */
export function maat(titel: string, stappen: Record<string, number>, lees: Lees<number>, zet: Zet<number>): Keuzegroep {
  const waarden = Object.values(stappen);
  const dichtstbij = (u: Uiterlijk) => {
    const nu = lees(u);
    return waarden.reduce((best, stap) => (Math.abs(nu - stap) < Math.abs(nu - best) ? stap : best));
  };
  const opties = Object.entries(stappen).map(
    ([naam, waarde]): Optie => ({ naam, gekozen: (u) => dichtstbij(u) === waarde, kies: met(zet, waarde) }),
  );
  return { titel, opties, metKleuren: false, telt: altijd };
}

export const jaNee = (titel: string, lees: Lees<boolean>, zet: Zet<boolean>, telt = altijd) =>
  vorm<'nee' | 'ja'>(titel, { nee: 'Nee', ja: 'Ja' }, (u) => (lees(u) ? 'ja' : 'nee'), (u, w) => zet(u, w === 'ja'), telt);
