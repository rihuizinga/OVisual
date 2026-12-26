import type { Gebeurtenis, Soort, Stand, Taak } from '../typen.ts';

/** Langer dan dit niets gehoord: dan weten we niet meer of een agent nog werkt. */
export const STIL_NA = 10 * 60_000;
const VERS_BESTAND = 90_000;

export type Houding =
  'typt' | 'leest' | 'zoekt' | 'toetst' | 'bekijkt' | 'sleutelt' | 'bewaart' | 'overlegt' | 'wacht' | 'koffie' | 'onbekend';

export interface Werkstand {
  rol: string;
  taak: Taak;
  houding: Houding;
  /** Korte zin voor boven het hoofd. */
  zin: string;
  /** Tijd van de laatste echte handeling. */
  laatst: string;
  bestanden: string[];
  bord: Bordstatus;
}

export type Bordstatus =
  'Aan het werk' | 'In reparatie' | 'Wacht op aansluiting' | 'Wacht op controle' | 'Vertrokken' | 'Afgerond' | 'Beschikbaar' | 'Onbekend';

const PER_SOORT: Record<Soort, [Houding, string]> = {
  start: ['typt', 'Begint'],
  leest: ['leest', 'Leest code'],
  zoekt: ['zoekt', 'Zoekt iets op'],
  schrijft: ['typt', 'Schrijft code'],
  verwijdert: ['typt', 'Ruimt op'],
  opdracht: ['typt', 'Aan het werk'],
  toets: ['toetst', 'Test het werk'],
  bekijkt: ['bekijkt', 'Bekijkt resultaat'],
  bewaart: ['bewaart', 'Bergt werk op'],
  overlegt: ['overlegt', 'Overlegt'],
  vraagt: ['overlegt', 'Vraagt jou iets'],
  wacht: ['wacht', 'Wacht'],
  klaar: ['koffie', 'Klaar'],
  bestand: ['typt', 'Schrijft code'],
  commit: ['bewaart', 'Bergt werk op'],
  'beurt-om': ['wacht', 'Beurt klaar'],
};

const isHandeling = ({ soort }: Gebeurtenis) => soort !== 'bestand' && soort !== 'commit';
const mislukt = ({ status, toetsuitslag }: Gebeurtenis) => status === 'fout' || (toetsuitslag?.mislukt ?? 0) > 0;
export const klokTijd = (tijd: string) =>
  new Date(tijd).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });

function klaarStatus(taak: Taak, isNu: boolean): Pick<Werkstand, 'houding' | 'zin' | 'bord'> {
  if (isNu && taak.samengevoegd) return { houding: 'koffie', zin: 'Klaar en overgenomen', bord: 'Vertrokken' };
  if (taak.eigenCommits + taak.wijzigingen.length > 0) return { houding: 'koffie', zin: 'Klaar', bord: 'Wacht op controle' };
  return { houding: 'koffie', zin: 'Klaar', bord: 'Afgerond' };
}

function bezigStatus(eigen: Gebeurtenis[], laatste: Gebeurtenis): Pick<Werkstand, 'houding' | 'zin' | 'bord'> {
  let [houding, zin] = PER_SOORT[laatste.soort];
  const toets = eigen.findLast(({ soort }) => soort === 'toets');
  const herstelt = toets !== undefined && toets !== laatste && mislukt(toets);
  if (herstelt && houding === 'typt') [houding, zin] = ['sleutelt', 'Herstelt een fout'];
  return { houding, zin, bord: herstelt ? 'In reparatie' : 'Aan het werk' };
}

/** Wat een agent op een moment deed, uitsluitend uit echte gebeurtenissen. `undefined`: nog niet begonnen. */
function werkstandVan(stand: Stand, taak: Taak, moment: number, isNu: boolean, anderenBezig: boolean): Werkstand | undefined {
  const eigen = stand.gebeurtenissen.filter(({ agent, tijd }) => agent === taak.id && Date.parse(tijd) <= moment);
  const handelingen = eigen.filter(isHandeling);
  const laatste = handelingen.at(-1);
  if (!laatste) return undefined;
  const basis = { rol: taak.rol, taak, laatst: laatste.tijd, bestanden: laatste.bestanden };
  if (laatste.soort === 'klaar' || (taak.klaar && moment >= Date.parse(taak.laatsteTeken)))
    return { ...basis, ...klaarStatus(taak, isNu) };
  if (laatste.soort === 'beurt-om' && taak.id === 'hoofd') {
    return anderenBezig
      ? { ...basis, houding: 'wacht', zin: 'Wacht op de agents', bord: 'Wacht op aansluiting' }
      : { ...basis, houding: 'koffie', zin: 'Beschikbaar', bord: 'Beschikbaar' };
  }
  if (moment - Date.parse(laatste.tijd) > STIL_NA) {
    return { ...basis, houding: 'onbekend', zin: `Stil sinds ${klokTijd(laatste.tijd)}`, bord: 'Onbekend' };
  }
  const bestand = eigen.findLast(({ soort }) => soort === 'bestand');
  const versBestand = bestand && moment - Date.parse(bestand.tijd) < VERS_BESTAND ? bestand.bestanden : [];
  const kijk = laatste.soort === 'opdracht' && versBestand.length > 0 ? { ...laatste, soort: 'schrijft' as const } : laatste;
  return { ...basis, ...bezigStatus(handelingen, kijk), bestanden: [...new Set([...versBestand, ...laatste.bestanden])] };
}

/** Per rol de nieuwste taak op dat moment. Hulpjes zonder eigen rol zie je alleen terwijl ze bezig zijn. */
export function werkstanden(stand: Stand, moment: number, isNu: boolean): Werkstand[] {
  const begonnen = stand.taken.filter(({ begonnen: tijd }) => Date.parse(tijd) <= moment);
  const perRol = Map.groupBy(begonnen, ({ rol }) => rol);
  const nieuwste = [...perRol.values()].map((taken) => taken.reduce((a, b) => (a.begonnen > b.begonnen ? a : b)));
  const anderen = nieuwste.filter(({ id }) => id !== 'hoofd').flatMap((taak) => werkstandVan(stand, taak, moment, isNu, false) ?? []);
  const bezig = anderen.some(({ houding }) => houding !== 'koffie' && houding !== 'onbekend');
  const hoofd = nieuwste.filter(({ id }) => id === 'hoofd').flatMap((taak) => werkstandVan(stand, taak, moment, isNu, bezig) ?? []);
  return [...hoofd, ...anderen.filter(({ rol, houding }) => rol !== 'Hulpje' || !['koffie', 'onbekend'].includes(houding))];
}

/** Loopt deze agent volgens het eigen laatste verslag ergens tegenaan, of is er iets nodig? */
export function vraagtAandacht({ verslagen }: Stand, rol: string, moment: number): boolean {
  const laatste = verslagen.findLast((verslag) => verslag.rol === rol && Date.parse(verslag.tijd) <= moment);
  return Boolean(laatste?.lastig || laatste?.nodig);
}

/** Rommel die op dat moment al ontdekt en nog niet opgelost was. */
export const rommelOp = (stand: Stand, moment: number) =>
  stand.problemen.filter(
    ({ eerstGezien, opgelostOp }) => Date.parse(eerstGezien) <= moment && (!opgelostOp || Date.parse(opgelostOp) > moment),
  );
