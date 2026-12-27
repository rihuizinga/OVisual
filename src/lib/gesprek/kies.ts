import { past, type Omgeving } from './omgeving';
import type { Geheugen, Ontmoeting } from './geheugen';
import type { Dienstactie, Dienstzinnen, Gebeurtenis, Gesprek, Persoon, Voorwaarden } from './typen';
import { VERDER, WEERZIEN, WEERZIEN_ZONDER, WEIGERT } from './zinnen';

export type Toeval = () => number;
export const kiesUit = <T>(lijst: readonly T[], toeval: Toeval): T => lijst[Math.floor(toeval() * lijst.length)]!;

/** Wat er gebeurt als je iemand aanspreekt. */
export type Aanbod =
  | { soort: 'gesprek'; gesprek: Gesprek; vanaf: string; inleiding: readonly string[] }
  | { soort: 'weigert'; zegt: string };

/** Komt iemand hiervoor naar je toe, dan gaat het daar eerst over. Het belangrijkste staat vooraan. */
const EERST: readonly Gebeurtenis[] = [
  'zwartrijden', 'fietsdiefstal', 'fietsTerug', 'kaartcontrole', 'kinderwagenTrap', 'wegvraag', 'verloren', 'zitplaats',
];

/** In de stad en op de toren praat niemand over het perron. Wie voor jou komt, zoals de politie, begint overal. */
const hoortHier = ({ als }: Gesprek, { plek }: Omgeving) =>
  (plek !== 'stad' && plek !== 'toren') || Boolean(als?.plek?.includes(plek) || (als?.gebeurt && EERST.includes(als.gebeurt)));

/** Recent gevoerde gesprekken komen pas terug als er niets nieuws meer is. */
function minstGehoord(lijst: readonly Gesprek[], gehad: readonly string[]): Gesprek[] {
  const nieuw = lijst.filter(({ id }) => !gehad.includes(id));
  if (nieuw.length > 0) return nieuw;
  return [...lijst].sort((a, b) => gehad.indexOf(a.id) - gehad.indexOf(b.id)).slice(0, 3);
}

/** Een gesprek over dit station of dit weer is leuker dan een dat altijd kan. */
function kiesGewogen(lijst: readonly Gesprek[], toeval: Toeval): Gesprek | undefined {
  const gewicht = ({ als }: Gesprek) => 1 + 3 * Object.keys(als ?? {}).length;
  let rest = toeval() * lijst.reduce((som, deel) => som + gewicht(deel), 0);
  return lijst.find((deel) => (rest -= gewicht(deel)) < 0) ?? lijst.at(-1);
}

/**
 * Iemands levensverhaal ligt vast na het eerste gesprek; daarna komen alleen vervolgen en losse onderwerpen.
 * Personeel praat over het werk, dus daarvan kan alles bij iedereen.
 */
function passend(lijst: readonly Gesprek[], nu: Omgeving, persoon: Persoon, geheugen: Geheugen): Gesprek[] {
  const eerder = geheugen.mensen[persoon.id];
  const kan = lijst.filter((deel) =>
    Boolean(deel.haast) === (persoon.afstand === 'haast')
    && deel.rol === persoon.rol
    && (!deel.kenmerk || deel.kenmerk === persoon.kenmerk)
    && (!deel.leeftijd || deel.leeftijd.includes(persoon.leeftijd))
    && hoortHier(deel, nu)
    && past(deel.als, nu, eerder?.afgerond)
    && deel.id !== eerder?.gesprek
    && (!eerder || deel.los || deel.als?.na || persoon.rol));
  for (const zaak of EERST) {
    const hierover = kan.filter(({ als }) => als?.gebeurt === zaak);
    if (hierover.length > 0) return minstGehoord(hierover, geheugen.gehad);
  }
  const eigen = kan.filter((deel) => !deel.aard || deel.aard.includes(persoon.aard));
  const vervolg = eigen.concat(kan).filter((deel) => deel.als?.na && !geheugen.gehad.includes(deel.id));
  if (vervolg.length > 0) return vervolg.slice(0, 1);
  return minstGehoord(eigen.length > 0 ? eigen : kan, geheugen.gehad);
}

function terugzien(lijst: readonly Gesprek[], eerder: Ontmoeting, toeval: Toeval): string {
  const weerzien = eerder.klaar && lijst.find(({ id }) => id === eerder.gesprek)?.knopen[eerder.knoop]?.weerzien;
  if (weerzien) return weerzien;
  const citaat = eerder.gezegd.at(-1);
  return citaat ? kiesUit(WEERZIEN, toeval).replace('{citaat}', citaat) : kiesUit(WEERZIEN_ZONDER, toeval);
}

/** Null als er niets past; dan kun je deze persoon beter niet laten aanspreken. */
export function kiesGesprek(
  lijst: readonly Gesprek[], nu: Omgeving, persoon: Persoon, geheugen: Geheugen, toeval: Toeval = Math.random,
): Aanbod | null {
  // Wie zijn fiets terug wil, praat altijd, ook met haast of muziek op.
  if (nu.gebeurt?.includes('fietsTerug') && persoon.afstand) {
    return kiesGesprek(lijst, nu, { ...persoon, afstand: undefined }, geheugen, toeval);
  }
  if (persoon.afstand === 'rust' || persoon.afstand === 'koptelefoon') {
    return { soort: 'weigert', zegt: kiesUit(WEIGERT[persoon.afstand], toeval) };
  }
  const eerder = geheugen.mensen[persoon.id];
  const open = eerder && !eerder.klaar ? lijst.find(({ id }) => id === eerder.gesprek) : undefined;
  if (eerder && open?.knopen[eerder.knoop] && hoortHier(open, nu) && past(open.als, nu, eerder.afgerond)) {
    return { soort: 'gesprek', gesprek: open, vanaf: eerder.knoop, inleiding: [kiesUit(VERDER, toeval)] };
  }
  const gesprek = kiesGewogen(passend(lijst, nu, persoon, geheugen), toeval);
  if (!gesprek) return persoon.afstand ? { soort: 'weigert', zegt: kiesUit(WEIGERT[persoon.afstand], toeval) } : null;
  return { soort: 'gesprek', gesprek, vanaf: 'begin', inleiding: eerder ? [terugzien(lijst, eerder, toeval)] : [] };
}

/** Kiest een uitwisseling of losse zin die nu klopt: liefst over wat er net gebeurt, en niet een van de laatste keren. */
export function kiesPassend<T extends { als?: Voorwaarden }>(
  lijst: readonly T[], nu: Omgeving, laatst: readonly T[] = [], toeval: Toeval = Math.random,
): T | null {
  const kan = lijst.filter(({ als }) => past(als, nu));
  const vers = kan.filter((deel) => !laatst.includes(deel));
  const hierover = vers.filter(({ als }) => als?.gebeurt);
  if (hierover.length > 0) return kiesUit(hierover, toeval);
  return kiesUit(vers.length > 0 ? vers : kan, toeval) ?? null;
}

/** Wat personeel zegt als je iets doet; geef de vorige zin mee, dan hoor je niet twee keer hetzelfde achter elkaar. */
export function kiesDienstzin(zinnen: Dienstzinnen, actie: Dienstactie, vorige?: string, toeval: Toeval = Math.random): string {
  return kiesUit(zinnen[actie].filter((zin) => zin !== vorige), toeval);
}
