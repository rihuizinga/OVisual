import { isZwart, LAATSTE, WITTE } from '@/lib/3d/piano/maten';

/** Welk stuk van de 88 toetsen onderin staat: vanaf welke witte toets, en hoeveel witte. */
export interface Bereik {
  begin: number;
  wit: number;
}

/** Zo breed is een toets waar je goed op kunt drukken. */
const GOED_PX = 44;
/** Een heel octaaf, van C tot C, en hoogstens anderhalf. */
const [MINST, MEEST] = [8, 12];
const OCTAAF = 7;
/** De C in het midden van de piano. */
export const MIDDEN = WITTE.indexOf(60);

const klem = ({ begin, wit }: Bereik): Bereik => ({ begin: Math.min(WITTE.length - wit, Math.max(0, begin)), wit });

export const pasOpBreedte = (begin: number, px: number): Bereik =>
  klem({ begin, wit: Math.min(MEEST, Math.max(MINST, Math.floor(px / GOED_PX))) });

export const schuif = ({ begin, wit }: Bereik, octaven: number) => klem({ begin: begin + octaven * OCTAAF, wit });

export interface Schermtoets {
  toets: number;
  zwart: boolean;
  /** Midden van de toets, in delen van de hele breedte. */
  plek: number;
}

/** De toetsen in beeld, van laag naar hoog. */
export function toetsenIn({ begin, wit }: Bereik): Schermtoets[] {
  return WITTE.slice(begin, begin + wit).flatMap((toets, i) => {
    const hier = { toets, zwart: false, plek: (i + 0.5) / wit };
    const heeftZwart = i < wit - 1 && toets < LAATSTE && isZwart(toets + 1);
    return heeftZwart ? [hier, { toets: toets + 1, zwart: true, plek: (i + 1) / wit }] : [hier];
  });
}

/** Hoe breed en hoe lang een zwarte toets is, als deel van een witte. */
export const ZWART = { breed: 0.64, lang: 0.6 };

/** Welke toets er onder je vinger zit; `x` en `y` zijn delen van het hele toetsenbord. Ernaast is null. */
export function toetsOp(bereik: Bereik, x: number, y: number): number | null {
  if (x < 0 || x >= 1 || y < 0 || y > 1) return null;
  const half = ZWART.breed / 2 / bereik.wit;
  const toetsen = toetsenIn(bereik);
  const zwart = y < ZWART.lang && toetsen.find((een) => een.zwart && Math.abs(een.plek - x) <= half);
  return (zwart || toetsen.find((een) => !een.zwart && Math.abs(een.plek - x) <= 0.5 / bereik.wit + 1e-9))?.toets ?? null;
}

/**
 * Legt het toetsenbord zo dat zo veel mogelijk van deze tonen erin past, met de eerste in elk geval. Het blijft liggen als de
 * eerste al in beeld is, want schuiven onder je handen is vervelend; `helemaal` kijkt of het beter kan.
 */
export function legBij(bereik: Bereik, tonen: readonly number[], helemaal = false): Bereik {
  const [eerste] = tonen;
  if (eerste === undefined) return bereik;
  const past = (stuk: Bereik) => {
    const in_ = new Set(toetsenIn(stuk).map(({ toets }) => toets));
    const mis = tonen.findIndex((toets) => !in_.has(toets));
    return mis < 0 ? tonen.length : mis;
  };
  if (past(bereik) >= (helemaal ? tonen.length : 1)) return bereik;
  let beste = bereik;
  for (let begin = 0; begin <= WITTE.length - bereik.wit; begin++) {
    const stuk = { begin, wit: bereik.wit };
    const [nu, best] = [past(stuk), past(beste)];
    const dichterbij = Math.abs(begin - bereik.begin) < Math.abs(beste.begin - bereik.begin);
    if (nu > best || (nu === best && nu > 0 && dichterbij)) beste = stuk;
  }
  return beste;
}

const NAMEN = ['C', 'C kruis', 'D', 'D kruis', 'E', 'F', 'F kruis', 'G', 'G kruis', 'A', 'A kruis', 'B'];
const octaaf = (toets: number) => Math.floor(toets / 12) - 1;
/** Voor een schermlezer: "F kruis 4". */
export const zegToets = (toets: number) => `${NAMEN[toets % 12]!} ${octaaf(toets)}`;
/** Voor op de toets: "F♯". */
export const toetsnaam = (toets: number) => NAMEN[toets % 12]!.replace(' kruis', '♯');

const WITTE_LETTERS = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'];
const ZWARTE_LETTERS = ['KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft'];
const OP_DE_TOETS: Record<string, string> = { Semicolon: ';', Quote: "'", BracketLeft: '[' };

/** Welke lettertoets van een computer bij welke pianotoets hoort: de middelste rij is wit, de rij erboven zwart. */
export function lettersVoor(bereik: Bereik): Map<string, number> {
  const letters = new Map<string, number>();
  WITTE.slice(bereik.begin, bereik.begin + bereik.wit).forEach((toets, i) => {
    const [wit, zwart] = [WITTE_LETTERS[i], ZWARTE_LETTERS[i]];
    if (wit) letters.set(wit, toets);
    if (zwart && i < bereik.wit - 1 && isZwart(toets + 1)) letters.set(zwart, toets + 1);
  });
  return letters;
}
export const letter = (code: string) => OP_DE_TOETS[code] ?? code.replace('Key', '');
