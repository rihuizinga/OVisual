import type { Loopwensen, Navigatie, Plaats } from '../../wereld/typen';
import type { Drukte } from './drukte';
import { isSchacht, naast, planRit, staanplek, ver, type Lift, type Liftrit } from './liftrit';
import type { Loper, Voortgang } from './loper';
import { draaiNaar, loopNaar } from './lopen';

const ROEP_SEC = 1;
/** Na zo lang wachten zoekt iemand een andere weg. Geeft hij het op, dan pas als de lift twee keer zo lang niet komt. */
const MAX_WACHT_SEC = 75;
const MAX_IN_CABINE = 4;
const GELIJK_M = 0.03;
const OP_PLEK_M = 0.15;
/** Zo ver kijk je wie er nog meer met de lift gaat. Wie verder van de deur staat, mag nog niet instappen: anders telt niemand hem mee. */
const KIJK_M = 6;
const INSTAP_M = 4.5;
const NAAR_BINNEN_SEC = 3;
/** Van het midden van de cabine tot net buiten de deur. */
const CABINE_M = 1.8;
const HAAK_SEC = 0.8;
/** Zo lang wacht je op iemand in de cabine die zelf loopt, zoals de speler: stilstaand gaat hij misschien mee, lopend komt hij eruit. */
const [STIL_SEC, LOOPT_SEC] = [2, 8];
const KIJK_POORT_M = 0.4;
/** Naast de deur wachten: opzij en naar achteren, in meters. */
const WACHTPLEKKEN = [
  [0.9, 0.1], [-0.9, 0.1], [0.9, 0.9], [-0.9, 0.9], [1.6, 0.3], [-1.6, 0.3], [0, 1.6], [0.8, 1.7], [-0.8, 1.7],
] as const;

/** Wat alle stappen van een liftrit nodig hebben. */
interface Beeld {
  navigatie: Navigatie;
  loper: Loper;
  rit: Liftrit;
  sec: number;
  drukte?: Drukte;
}

/** Iedereen die met dezelfde lift bezig is, rond deze plekken. */
function anderen({ loper, rit, drukte }: Beeld, ...bij: Plaats[]): { rit: Liftrit; plek: Plaats }[] {
  const uit = new Map<Liftrit, Plaats>();
  for (const plek of bij) {
    drukte?.rond(plek, KIJK_M, (ander) => {
      if (ander !== loper && ander.lift?.lift === rit.lift) uit.set(ander.lift, ander.plek);
    });
  }
  return [...uit].map(([ander, plek]) => ({ rit: ander, plek }));
}

function kiesWachtplek(beeld: Beeld): Plaats {
  const { navigatie, rit } = beeld;
  const [halte, erin] = [rit.route[rit.halte]!, rit.route[rit.uit - 1]!];
  const wachtenden = anderen(beeld, halte, erin).filter((ander) => ander.rit.fase === 'wachten');
  const bezet = wachtenden.map((ander) => ander.rit.plek);
  const kansen = WACHTPLEKKEN.map(([opzij, terug]) => naast(navigatie, halte, erin, halte, [opzij, -terug]));
  const vrij = (plek: Plaats) => !isSchacht(navigatie.vloerBij(plek)) && bezet.every((ander) => ver(ander, plek) > 0.55);
  // Is alles bezet, dan achteraan aansluiten.
  return kansen.find((plek) => ver(plek, halte) > 0.7 && vrij(plek)) ?? naast(navigatie, halte, erin, halte, [0, -2.6]);
}

/** Komt er nog iemand uit die niet volgens een liftrit loopt? Van de speler weten we niet of hij eruit wil; geef hem even de tijd. */
function laatVoor({ navigatie, loper, rit, sec, drukte }: Beeld): boolean {
  let geduld = 0;
  drukte?.rond(rit.route[rit.uit - 1]!, KIJK_M, (ander) => {
    if (ander === loper || ander.lift || !isSchacht(navigatie.vloerBij(ander.plek))) return;
    if (ver(ander.plek, rit.route[rit.uit - 1]!) > CABINE_M) return;
    geduld = Math.max(geduld, Math.hypot(ander.vx, ander.vz) > 0.1 ? LOOPT_SEC : STIL_SEC);
  });
  rit.voorgelaten = geduld > 0 ? rit.voorgelaten + sec : 0;
  return rit.voorgelaten < geduld;
}

/** Eerst laten uitstappen, dan één voor één naar binnen, en vol is vol. */
function magErin(beeld: Beeld): boolean {
  const { navigatie, rit } = beeld;
  const erin = rit.route[rit.uit - 1]!;
  if (ver(beeld.loper.plek, rit.route[rit.halte]!) > INSTAP_M) return false;
  if (!rit.lift.open(rit.van) || Math.abs(rit.lift.hoogte() - erin.y) > GELIJK_M) return false;
  const samen = anderen(beeld, rit.route[rit.halte]!, erin).map((ander) => ander.rit);
  const mee = samen.filter(({ fase }) => fase !== 'heen' && fase !== 'wachten');
  if (mee.length >= MAX_IN_CABINE) return false;
  if (mee.some(({ fase, naar }) => fase === 'uitstappen' || fase === 'instappen' || naar === rit.van)) return false;
  if (laatVoor(beeld)) return false;
  rit.plek = staanplek(navigatie, navigatie.vloerBij(erin)!, rit.route[rit.halte]!, mee.map(({ plek }) => plek));
  return true;
}

function sta({ loper, sec }: Beeld, richting: Plaats | undefined) {
  [loper.vx, loper.vz, loper.stil, loper.terug] = [0, 0, 0, false];
  if (richting && ver(richting, loper.plek) > 0.1) {
    loper.hoek = draaiNaar(loper.hoek, Math.atan2(richting.x - loper.plek.x, loper.plek.z - richting.z), 3 * sec);
  }
}

/** Ook een poortje dat net voor iemand anders openstaat, telt mee. */
function langsPoort(navigatie: Navigatie, route: readonly Plaats[]): boolean {
  return route.slice(1).some((naar, i) => {
    const van = route[i]!;
    const stukjes = Math.ceil(ver(van, naar) / KIJK_POORT_M);
    return Array.from({ length: stukjes + 1 }, (_, n) => n / Math.max(1, stukjes)).some((deel) => navigatie.vloerBij({
      x: van.x + (naar.x - van.x) * deel, y: van.y + (naar.y - van.y) * deel, z: van.z + (naar.z - van.z) * deel,
    })?.poort);
  });
}

/**
 * Duurt het te lang, dan een andere weg zonder lift. Is het alleen druk, dan ga je daarvoor niet door een poortje: uitchecken en
 * verderop weer inchecken doet niemand. Komt de lift helemaal niet, dan wel.
 */
function wachtTeLang({ navigatie, loper, rit, sec }: Beeld): Voortgang {
  const nu = (sinds: number) => sinds >= MAX_WACHT_SEC && sinds - sec < MAX_WACHT_SEC;
  const komtNiet = nu(rit.dicht);
  if (nu(rit.gewacht) || komtNiet) {
    const metKaart = komtNiet && loper.wensen?.metKaart === true;
    const wensen: Loopwensen & { zonderLiften: boolean } = { ...loper.wensen, metKaart, zonderLiften: true };
    const anders = navigatie.route(loper.plek, loper.route.at(-1)!, wensen);
    if (anders && (komtNiet || !langsPoort(navigatie, anders))) {
      Object.assign(loper, { route: anders, volgende: 1, stil: 0, terug: false, lift: null });
    }
  }
  if (rit.dicht < 2 * MAX_WACHT_SEC) return 'onderweg';
  loper.lift = null;
  return 'vast';
}

function wacht(beeld: Beeld): Voortgang {
  const { navigatie, loper, rit, sec, drukte } = beeld;
  if (navigatie.vloerBij(loper.plek)?.soort === 'lift') {
    // Door de drukte toch naar binnen geduwd: dan rijd je mee.
    rit.fase = 'instappen';
    return stapIn(beeld);
  }
  if (rit.gewacht === 0) rit.plek = kiesWachtplek(beeld);
  rit.gewacht += sec;
  rit.dicht = rit.lift.open(rit.van) ? 0 : rit.dicht + sec;
  if (magErin(beeld)) {
    [rit.fase, loper.volgende, loper.stil] = ['instappen', rit.halte, 0];
    return 'onderweg';
  }
  if (ver(loper.plek, rit.plek) > 0.25 && loper.stil < 1) loopNaar(navigatie, loper, rit.plek, sec, { drukte, stop: true });
  else sta(beeld, rit.route[rit.uit - 1]);
  return wachtTeLang(beeld);
}

function stapIn(beeld: Beeld): Voortgang {
  const { navigatie, loper, rit, sec, drukte } = beeld;
  const soort = navigatie.vloerBij(loper.plek)?.soort;
  const cabineHier = Math.abs(rit.lift.hoogte() - rit.lift.niveaus[rit.van]!) < GELIJK_M;
  if (soort === 'lift' && !cabineHier) {
    // Wie hier begint terwijl de cabine elders is, blijft staan tot die er is.
    sta(beeld, undefined);
    return 'onderweg';
  }
  // Gaat de deur dicht terwijl je nog een plekje zoekt, dan ga je gewoon mee.
  if (soort === 'lift' && (ver(loper.plek, rit.plek) < OP_PLEK_M || loper.stil > 0.6 || !rit.lift.open(rit.van))) {
    [rit.fase, rit.plek] = ['rijden', loper.plek];
    return rijd(beeld);
  }
  const nogBuiten = soort !== 'lift' && soort !== 'deur';
  const teLaat = nogBuiten && !rit.lift.open(rit.van);
  if (teLaat || loper.stil > NAAR_BINNEN_SEC || (nogBuiten && laatVoor(beeld))) {
    [rit.fase, loper.stil, rit.plek] = ['wachten', 0, kiesWachtplek(beeld)];
    return 'onderweg';
  }
  const doel = soort === 'lift' || loper.volgende >= rit.uit - 1 ? rit.plek : rit.route[loper.volgende]!;
  loopNaar(navigatie, loper, doel, sec, { drukte: soort === 'lift' || soort === 'deur' ? undefined : drukte, stop: doel === rit.plek });
  return 'onderweg';
}

/** Eén voor één naar buiten; wie het dichtst bij de deur staat gaat eerst. */
function magEruit(beeld: Beeld): boolean {
  const { loper, rit } = beeld;
  // Voor iedereen dezelfde maat, anders laten twee mensen elkaar eindeloos voorgaan.
  const totDeur = ({ route, uit }: Liftrit, plek: Plaats) => ver(plek, route[uit + 1] ?? plek);
  const zelf = totDeur(rit, loper.plek);
  return anderen(beeld, loper.plek).every(({ rit: ander, plek }) =>
    ander.fase !== 'uitstappen' && !(ander.fase === 'rijden' && ander.naar === rit.naar && totDeur(ander, plek) < zelf - 0.01));
}

function rijd(beeld: Beeld): Voortgang {
  const { loper, rit } = beeld;
  const y = rit.lift.niveaus[rit.naar]!;
  loper.plek = { ...loper.plek, y: rit.lift.hoogte() };
  sta(beeld, rit.route[rit.uit + 1]);
  if (rit.lift.open(rit.naar) && Math.abs(loper.plek.y - y) < GELIJK_M && magEruit(beeld)) {
    loper.plek = { ...loper.plek, y };
    [rit.fase, loper.volgende] = ['uitstappen', rit.uit];
  }
  return 'onderweg';
}

/** Verder over de route tot je de deur uit bent. Gaat de deur eerder dicht, dan rijd je nog een keer mee. */
function stapUit({ navigatie, loper, rit, sec }: Beeld): Voortgang | null {
  const vloer = navigatie.vloerBij(loper.plek);
  // Blijf je achter een deurstijl haken, dan eerst terug naar het midden van de cabine.
  if (loper.stil > HAAK_SEC && loper.volgende > rit.uit) loper.terug = true;
  const doel = rit.route[loper.terug ? loper.volgende - 1 : loper.volgende];
  if (!doel || (vloer && !isSchacht(vloer))) {
    loper.lift = null;
    return null;
  }
  if (vloer?.soort === 'lift' && !rit.lift.open(rit.naar)) rit.fase = 'rijden';
  // In de cabine is het krap: je schuift langs elkaar in plaats van op elkaar te wachten.
  else loopNaar(navigatie, loper, doel, sec, { stop: false });
  return 'onderweg';
}

/** Regelt alles rond een lift op de route: roepen, wachten, instappen, meerijden, uitstappen. Null betekent: loop gewoon verder. */
export function metLift(navigatie: Navigatie, loper: Loper, sec: number, liften: readonly Lift[], drukte?: Drukte): Voortgang | null {
  if (loper.lift && loper.lift.route !== loper.route) loper.lift = null;
  loper.lift ??= planRit(navigatie, loper, liften);
  const rit = loper.lift;
  if (!rit) return null;
  if (rit.fase === 'heen') {
    if (loper.volgende <= rit.halte) return null;
    [rit.fase, loper.terug] = ['wachten', false];
  }
  rit.geroepen += sec;
  if (rit.geroepen > ROEP_SEC) {
    rit.lift.roep(rit.fase === 'wachten' || rit.fase === 'instappen' ? rit.van : rit.naar);
    rit.geroepen = 0;
  }
  const beeld = { navigatie, loper, rit, sec, drukte };
  if (rit.fase === 'wachten') return wacht(beeld);
  if (rit.fase === 'instappen') return stapIn(beeld);
  return rit.fase === 'rijden' ? rijd(beeld) : stapUit(beeld);
}
