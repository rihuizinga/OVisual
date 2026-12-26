import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Zoekvraag } from '@/services/ov/types';
import type { Scherm } from './schermen';

const SLEUTEL = 'ovisual.open';
/** Ophogen als de vorm van een scherm verandert; oude reizen gaan dan weg in plaats van stuk. */
const VERDER = 'ovisual.verder';
const VERSIE = 1;
const MINUUT_MS = 60_000;
/** Zo lang na aankomst of na het gezochte vertrek is een reis nog nuttig. */
const NA_AANKOMST_MIN = 60;
const NA_ZOEKEN_MIN = 30;
/** Te zwaar voor sommige telefoons. Laadt de pagina daardoor steeds opnieuw, dan openen we alleen de reis. */
const ZWAAR = ['station3d', 'meerijden'];

interface Bewaard {
  versie: number;
  stapel: Scherm[];
  /** Moment waarop de app dit zware scherm zelf weer opende. */
  zwaarHersteld: number | null;
}

let zwaarHersteld: number | null = null;

const isZwaar = ({ soort }: Scherm) => ZWAAR.includes(soort);
const isHalte = (halte: unknown) => typeof (halte as Zoekvraag['van'] | null)?.id === 'string';

/** Van buiten de app kan alles komen: een oudere versie, of een half opgeslagen reis. */
function isBruikbaar(scherm: Scherm): boolean {
  if (typeof scherm?.soort !== 'string') return false;
  if (scherm.soort !== 'advies' && scherm.soort !== 'details') return true;
  const { van, naar, datum, tijd, opties } = scherm.zoekvraag;
  const tekstKlopt = typeof datum === 'string' && typeof tijd === 'string';
  const vraagKlopt = isHalte(van) && isHalte(naar) && tekstKlopt && Array.isArray(opties.vervoer);
  if (scherm.soort === 'advies') return vraagKlopt;
  const { etappes } = scherm.reis;
  return vraagKlopt && etappes.length > 0 && etappes.every(({ vertrek, aankomst }) => Boolean(vertrek.halteId && aankomst.halteId));
}

function isVoorbij(stapel: Scherm[], nu: number): boolean {
  const details = stapel.find((scherm) => scherm.soort === 'details');
  if (details) return !(Date.parse(details.reis.etappes.at(-1)!.aankomst.verwacht) + NA_AANKOMST_MIN * MINUUT_MS > nu);
  const advies = stapel.find((scherm) => scherm.soort === 'advies');
  const grens = nederlandseTijd(new Date(nu - NA_ZOEKEN_MIN * MINUUT_MS));
  return !advies || `${advies.zoekvraag.datum} ${advies.zoekvraag.tijd}` < `${grens.datum} ${grens.tijd}`;
}

/** Herlaadt de app zichzelf, dan komt elk scherm terug, ook als er geen reis open is. */
export function zetVerderNaHerladen() {
  sessionStorage.setItem(VERDER, 'ja');
}

function neemVerder(): boolean {
  const verder = sessionStorage.getItem(VERDER) === 'ja';
  // Pas na deze keer tekenen: React leest in de ontwikkelstand twee keer.
  if (verder) setTimeout(() => sessionStorage.removeItem(VERDER));
  return verder;
}

export function wisOpenReis() {
  try {
    localStorage.removeItem(SLEUTEL);
  } catch {
    // Zonder opslag is er ook niets om te wissen.
  }
}

/** De schermen die openstonden, of niets als er geen reis is of de reis voorbij is. Alleen op dit toestel. */
export function leesOpenReis(nu = Date.now()): Scherm[] {
  try {
    const bewaard = JSON.parse(localStorage.getItem(SLEUTEL) ?? 'null') as Bewaard | null;
    if (bewaard?.versie !== VERSIE || !bewaard.stapel.every(isBruikbaar)) return [];
    if (!neemVerder() && isVoorbij(bewaard.stapel, nu)) return [];
    const netHersteld = bewaard.zwaarHersteld !== null && nu - bewaard.zwaarHersteld < MINUUT_MS;
    const eersteZwaar = bewaard.stapel.findIndex(isZwaar);
    const stapel = netHersteld && eersteZwaar > 0 ? bewaard.stapel.slice(0, eersteZwaar) : bewaard.stapel;
    zwaarHersteld = stapel.some(isZwaar) ? nu : null;
    return stapel;
  } catch {
    return [];
  }
}

export function bewaarOpenReis(stapel: Scherm[]) {
  if (stapel.length === 0) return wisOpenReis();
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify({ versie: VERSIE, stapel, zwaarHersteld } satisfies Bewaard));
  } catch {
    // Zonder opslag, bijvoorbeeld in een privévenster, werkt alles behalve terugkomen.
  }
}
