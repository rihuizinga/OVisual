import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Zoekvraag } from '@/services/ov/types';
import type { Scherm } from './schermen';

const SLEUTEL = 'ovisual.open';
const VERDER = 'ovisual.verder';
/** Ophogen als de vorm van een scherm verandert; oude reizen gaan dan weg in plaats van stuk. */
const VERSIE = 2;
const MINUUT_MS = 60_000;
/** Zo lang na aankomst of na het gezochte vertrek is een reis nog nuttig. */
const NA_AANKOMST_MIN = 60;
const NA_ZOEKEN_MIN = 30;

/** Deze schermen vullen het hele scherm; ze passen niet op de telefoon van je personage. */
const HEEL_SCHERM: readonly Scherm['soort'][] = ['station3d', 'meerijden', 'vliegen'];
export const vultScherm = ({ soort }: Scherm) => HEEL_SCHERM.includes(soort);

/** Hier begin je, zonder menu. */
const BEGIN: Scherm = { soort: 'wereld', station: { id: 'DT', naam: 'Delft' } };

interface Bewaard {
  versie: number;
  /** Alles wat openstond. Alleen nodig als de app zichzelf herlaadt. */
  stapel: Scherm[];
  /** De reis op je telefoon; die blijft bewaard als je hem wegstopt. */
  reis: Scherm[];
}

const isHalte = (halte: unknown) => typeof (halte as Zoekvraag['van'] | null)?.id === 'string';

/** Van buiten de app kan alles komen: een oudere versie, of een half opgeslagen reis. */
function isBruikbaar(scherm: Scherm): boolean {
  if (typeof scherm?.soort !== 'string') return false;
  if (scherm.soort === 'wereld') return isHalte(scherm.station);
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

function leesBewaard(): Bewaard | null {
  try {
    const bewaard = JSON.parse(localStorage.getItem(SLEUTEL) ?? 'null') as Bewaard | null;
    return bewaard?.versie === VERSIE && [...bewaard.stapel, ...bewaard.reis].every(isBruikbaar) ? bewaard : null;
  } catch {
    return null;
  }
}

/** Je begint in de wereld. Alleen als de app zichzelf herlaadde, staat alles er weer zoals het was. */
export function leesOpenSchermen(): Scherm[] {
  const stapel = leesBewaard()?.stapel ?? [];
  return stapel[0]?.soort === 'wereld' && neemVerder() ? stapel : [BEGIN];
}

/** De reis die nog op je telefoon staat, of niets als die voorbij is. Alleen op dit toestel. */
export function leesOpenReis(nu = Date.now()): Scherm[] {
  const reis = leesBewaard()?.reis ?? [];
  return isVoorbij(reis, nu) ? [] : reis;
}

export function bewaarOpenSchermen(stapel: Scherm[]) {
  const telefoon = stapel.findIndex(({ soort }) => soort === 'telefoon');
  // Zit de telefoon in je zak, dan blijft staan wat erop stond.
  const reis = telefoon < 0 ? leesBewaard()?.reis ?? [] : stapel.slice(telefoon + 1).filter((scherm) => !vultScherm(scherm));
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify({ versie: VERSIE, stapel, reis } satisfies Bewaard));
  } catch {
    // Zonder opslag, bijvoorbeeld in een privévenster, werkt alles behalve terugkomen.
  }
}
