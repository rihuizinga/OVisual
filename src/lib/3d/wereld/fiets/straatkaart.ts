import { werkRijroute, type Rijdbaar } from '../../fiets';
import type { Werk } from '../../navigatie/werk';
import type { Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import type { Punt } from '../../spoor/spoorpad';
import type { Plaats } from '../typen';

const CEL_M = 0.5;
/** Ritten beginnen en eindigen aan de rand, zodat fietsers langs komen in plaats van midden op straat te stoppen. */
const VER_DEEL = 0.9;
/** Van zo weinig eindpunten kom je nergens. */
const [OM_DE, MINSTENS] = [19, 8];
/** Loopt een weg na zo'n smal strookje stoep gewoon door, dan rijden fietsers eroverheen. */
const STROOK_CELLEN = 6;
/** Zo vaak rijdt iemand door de straat waar jij bent. */
const LANGS_JOU = 0.65;
const [WEG, STOEP, STROOK] = [1, 2, 3];

interface Wijk {
  /** Overal in deze straten een plek, om te weten hoe dichtbij ze zijn. */
  plekken: Punt[];
  eindpunten: Punt[];
}

/** Alle aaneengesloten stukken weg, elk als rij cellen. */
function zoekDelen(kan: (cel: number) => boolean, aantal: number, breed: number): number[][] {
  const gehad = new Uint8Array(aantal);
  const delen: number[][] = [];
  for (let begin = 0; begin < aantal; begin++) {
    if (!kan(begin) || gehad[begin]) continue;
    const deel = [begin];
    gehad[begin] = 1;
    for (let i = 0; i < deel.length; i++) {
      for (const stap of [1, -1, breed, -breed]) {
        const buur = deel[i]! + stap;
        if (!kan(buur) || gehad[buur]) continue;
        gehad[buur] = 1;
        deel.push(buur);
      }
    }
    delen.push(deel);
  }
  return delen;
}

/** Ligt deze stoepcel tussen twee stukken weg die vlak tegenover elkaar liggen? */
function isStrook(cellen: Uint8Array, cel: number, breed: number): boolean {
  const totWeg = (stap: number) => {
    for (let i = 1; i <= STROOK_CELLEN; i++) if (cellen[cel + stap * i] === WEG) return i;
    return Infinity;
  };
  return [1, breed, breed + 1, breed - 1].some((stap) => totWeg(stap) + totWeg(-stap) - 1 <= STROOK_CELLEN);
}

const totPunt = ([x, z]: Punt, naar: Pick<Plaats, 'x' | 'z'>) => Math.hypot(x - naar.x, z - naar.z);
const dichtbij = ({ plekken }: Wijk, ik: Pick<Plaats, 'x' | 'z'>) => Math.min(...plekken.map((punt) => totPunt(punt, ik)));

/** Waar fietsers rijden, afgelezen van dezelfde straatvloer als die van jou. Wordt in kleine hapjes gemaakt. */
export function maakStraatkaart(rijdbaar: Rijdbaar, straal: number, hoogte: Straathoogte) {
  const breed = Math.ceil((straal * 2) / CEL_M);
  const cellen = new Uint8Array(breed * breed);
  const plek = (cel: number): Punt => [((cel % breed) + 0.5) * CEL_M - straal, (Math.floor(cel / breed) + 0.5) * CEL_M - straal];
  let volgende = 0;
  let wijken: Wijk[] | null = null;

  const celOp = (x: number, z: number) => {
    const [kolom, rij] = [Math.floor((x + straal) / CEL_M), Math.floor((z + straal) / CEL_M)];
    return kolom >= 0 && rij >= 0 && kolom < breed && rij < breed ? cellen[rij * breed + kolom]! : 0;
  };
  const isWeg = (waarde: number | undefined) => waarde === WEG || waarde === STROOK;
  const soort = (x: number, z: number) => (isWeg(celOp(x, z)) ? ('straat' as const) : null);
  /** Alleen waar je echt mag fietsen: een ander stapt onderweg niet af. */
  const straat: Rijdbaar = (waar) => {
    const grond = rijdbaar(waar);
    if (grond?.soort !== 'voetgebied') return grond;
    return celOp(waar.x, waar.z) === STROOK ? { ...grond, soort: 'straat' } : null;
  };

  function lees(cel: number) {
    const [x, z] = plek(cel);
    const grond = Math.hypot(x, z) < straal - 1 ? rijdbaar({ x, y: hoogte(x, z), z }) : null;
    if (grond) cellen[cel] = grond.soort === 'voetgebied' ? STOEP : WEG;
  }
  function verbind(cel: number) {
    if (cellen[cel] === STOEP && isStrook(cellen, cel, breed)) cellen[cel] = STROOK;
  }
  function kiesWijken(): Wijk[] {
    return zoekDelen((cel) => isWeg(cellen[cel]), cellen.length, breed).map((deel) => {
      const plekken = deel.filter((_, i) => i % OM_DE === 0).map(plek);
      return { plekken, eindpunten: plekken.filter(([x, z]) => Math.hypot(x, z) > straal * VER_DEEL) };
    }).filter(({ eindpunten }) =>
      eindpunten.length >= MINSTENS && eindpunten.some((a) => eindpunten.some(([x, z]) => totPunt(a, { x, z }) >= straal)));
  }

  return {
    straat,
    /** Werk hooguit `ms` door. Geeft waar als de kaart klaar is. */
    werk(ms: number): boolean {
      if (wijken) return true;
      const tot = performance.now() + ms;
      while (volgende < cellen.length * 2) {
        if (volgende < cellen.length) lees(volgende);
        else verbind(volgende - cellen.length);
        if (++volgende % 64 === 0 && performance.now() > tot) return false;
      }
      wijken = kiesWijken();
      return true;
    },
    /**
     * Een rit door de buurt, meestal door de straat waar jij bent, naar een plek die mag; `null` als die er niet is.
     * In hapjes, want de hele stad afzoeken duurt langer dan één beeld. Met `vanaf` gaat de rit daar verder.
     */
    rit(
      toeval: () => number, ik: Pick<Plaats, 'x' | 'z'>, magEindigen: (punt: Punt) => boolean, vanaf?: Punt,
    ): Werk<Punt[] | null> | null {
      if (!wijken?.length) return null;
      const kies = <T>(uit: readonly T[]) => uit[Math.floor(toeval() * uit.length)]!;
      const wijkBij = (plek: Pick<Plaats, 'x' | 'z'>) => wijken!.reduce((a, b) => (dichtbij(b, plek) < dichtbij(a, plek) ? b : a));
      const { eindpunten } = vanaf ? wijkBij({ x: vanaf[0], z: vanaf[1] }) : toeval() < LANGS_JOU ? wijkBij(ik) : kies(wijken);
      const [van, naar] = [vanaf ?? kies(eindpunten), kies(eindpunten)];
      const past = totPunt(van, { x: naar[0], z: naar[1] }) >= straal && magEindigen(naar);
      return past ? werkRijroute({ soort, straal }, van, naar) : null;
    },
  };
}

export type Straatkaart = ReturnType<typeof maakStraatkaart>;
