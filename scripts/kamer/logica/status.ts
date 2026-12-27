import type { Gebeurtenis, Soort, Stand, Taak, Verslag } from '../typen.ts';
import { draaitNu, isNieuw, LANG_STIL, werktElders, zegtKlaar } from './elders.ts';
import { aantalBestanden } from './inkorten.ts';

/** Langer dan dit niets gehoord: dan weten we niet meer of een agent nog werkt. */
export const STIL_NA = 10 * 60_000;
/** Een opdracht die nog loopt mag langer duren; het logboek zwijgt dan tot de uitkomst er is. */
const LOOPT_TOT = 30 * 60_000;
const VERS_BESTAND = 90_000;

export type Houding =
  | 'typt'
  | 'leest'
  | 'zoekt'
  | 'toetst'
  | 'bekijkt'
  | 'sleutelt'
  | 'bewaart'
  | 'overlegt'
  | 'wacht'
  | 'koffie'
  | 'bezorgt'
  | 'onderweg'
  | 'onbekend';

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
  /** Werkt op een andere computer; het verslag is dan het enige teken. */
  elders?: boolean;
}

export type Bordstatus =
  | 'Aan het werk'
  | 'Begint net'
  | 'Wacht op aansluiting'
  | 'Klaar'
  | 'Beschikbaar'
  | 'Onbekend'
  | 'Op eigen computer'
  | 'Werkt, lang geen verslag'
  | 'Even stil'
  | 'Uit'
  | 'Vraag aan jou';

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
  if (isNu && taak.samengevoegd) return { houding: 'koffie', zin: 'Klaar en overgenomen', bord: 'Klaar' };
  if (taak.eigenCommits + aantalBestanden(taak) > 0) return { houding: 'koffie', zin: 'Klaar, wacht op controle', bord: 'Klaar' };
  return { houding: 'koffie', zin: 'Klaar', bord: 'Klaar' };
}

/** Hulpjes en de koerier hebben geen bureau. De koerier loopt binnen als er net iets bezorgd is. */
export const KOERIER = 'Koerier';
export const heeftBureau = (rol: string) => rol !== 'Hulpje' && rol !== KOERIER;
/** Keurmeesters en QA bouwen niets; ze zitten samen aan de keurtafel. */
export const isKeurmeester = (rol: string) => /keurmeester$|^qa$|^controle$/i.test(rol);
/** Ruim een minuut: de stand die je ziet is gemaakt vlak voordat hij bezorgd werd. */
const BEZORGT = 80_000;
const koerierStatus = (bezorgd: Gebeurtenis | undefined, moment: number): Pick<Werkstand, 'houding' | 'zin' | 'bord'> =>
  bezorgd && moment - Date.parse(bezorgd.tijd) < BEZORGT
    ? { houding: 'bezorgt', zin: 'Brengt nieuws', bord: 'Aan het werk' }
    : { houding: 'onderweg', zin: 'Haalt nieuws op', bord: 'Aan het werk' };

function bezigStatus(eigen: Gebeurtenis[], laatste: Gebeurtenis): Pick<Werkstand, 'houding' | 'zin' | 'bord'> {
  let [houding, zin] = PER_SOORT[laatste.soort];
  const toets = eigen.findLast(({ soort, status }) => soort === 'toets' && status !== 'loopt');
  const herstelt = toets !== undefined && mislukt(toets);
  if (herstelt && houding === 'typt') [houding, zin] = ['sleutelt', 'Herstelt een fout'];
  return { houding, zin, bord: 'Aan het werk' };
}

const laatsteVerslag = ({ verslagen }: Stand, rol: string, moment: number): Verslag | undefined =>
  verslagen.findLast((verslag) => verslag.rol === rol && Date.parse(verslag.tijd) <= moment);

/**
 * Iemand op een eigen computer. We zien dan een verslag, de meting van die computer, werk dat is opgestuurd, en of de
 * sessie draait. Pas als dat allemaal ontbreekt of oud is, weten we het echt niet.
 */
function eldersStatus(stand: Stand, taak: Taak, laatste: Gebeurtenis | undefined, moment: number): Werkstand {
  const { rol } = taak;
  const verslag = laatsteVerslag(stand, rol, moment);
  const plek = stand.eigen?.find((een) => een.rol === rol);
  const duw = stand.tekens?.rollen.find((een) => een.rol === rol)?.duw;
  const voorbij = (tijd: string | undefined) => (tijd && Date.parse(tijd) <= moment ? new Date(tijd).toISOString() : '');
  const gemeld = voorbij(plek?.laatst);
  const verder = [laatste?.tijd ?? '', verslag?.tijd ?? '', voorbij(duw)].sort().at(-1)!;
  const laatst = [verder, gemeld].sort().at(-1) || taak.begonnen;
  const draait = draaitNu(stand, rol, moment);
  const basis = { rol, taak, laatst, bestanden: [], elders: true };
  // Uitgezet, tenzij er daarna toch weer een teken kwam.
  if (draait === 'uit' || (draait !== 'ja' && plek?.uit && gemeld && gemeld >= verder))
    return { ...basis, houding: 'onbekend', zin: 'Staat uit', bord: 'Uit' };
  if (zegtKlaar(verslag)) return { ...basis, houding: 'koffie', zin: 'Zegt: ik ben klaar', bord: 'Klaar' };
  const lang = (tijd: string) => moment - Date.parse(tijd) > LANG_STIL;
  if (draait !== 'ja' && lang(laatst)) {
    const bord = draait === 'nee' ? 'Even stil' : 'Onbekend';
    return { ...basis, houding: 'onbekend', zin: `Stil sinds ${klokTijd(laatst)}`, bord };
  }
  return lang(verslag?.tijd ?? taak.begonnen)
    ? { ...basis, houding: 'typt', zin: 'Werkt, lang geen verslag', bord: 'Werkt, lang geen verslag' }
    : { ...basis, houding: 'typt', zin: 'Werkt op een eigen computer', bord: 'Op eigen computer' };
}

/** Oude handelingen gaan niet altijd mee met de verse stand. Dan telt wat de taak zelf nog weet. */
function zonderHandeling(taak: Taak, moment: number, isNu: boolean): Werkstand | undefined {
  const stil = moment - Date.parse(taak.laatsteTeken);
  if (stil < 0) return undefined;
  const basis = { rol: taak.rol, taak, laatst: taak.laatsteTeken, bestanden: [] };
  if (taak.klaar) return { ...basis, ...klaarStatus(taak, isNu) };
  if (isNieuw(taak) && stil <= LANG_STIL) return { ...basis, houding: 'wacht', zin: 'Begint net', bord: 'Begint net' };
  if (stil > STIL_NA) return { ...basis, houding: 'onbekend', zin: `Stil sinds ${klokTijd(taak.laatsteTeken)}`, bord: 'Onbekend' };
  return { ...basis, houding: 'typt', zin: 'Aan het werk', bord: 'Aan het werk' };
}

/** Wat een agent op een moment deed, uitsluitend uit echte gebeurtenissen. `undefined`: nog niet begonnen. */
function werkstandVan(stand: Stand, taak: Taak, moment: number, isNu: boolean, anderenBezig: boolean): Werkstand | undefined {
  const eigen = stand.gebeurtenissen.filter(({ agent, tijd }) => agent === taak.id && Date.parse(tijd) <= moment);
  const handelingen = eigen.filter(isHandeling);
  const laatste = handelingen.at(-1);
  const verslag = laatsteVerslag(stand, taak.rol, moment);
  const plek = stand.eigen?.find(({ rol }) => rol === taak.rol);
  if (werktElders(taak, laatste, verslag, { moment, stilNa: STIL_NA, plek })) return eldersStatus(stand, taak, laatste, moment);
  if (!laatste) return zonderHandeling(taak, moment, isNu);
  const basis = { rol: taak.rol, taak, laatst: laatste.tijd, bestanden: laatste.bestanden };
  if (laatste.soort === 'klaar' || (taak.klaar && moment >= Date.parse(taak.laatsteTeken)))
    return { ...basis, ...klaarStatus(taak, isNu) };
  if (laatste.soort === 'beurt-om' && taak.id === 'hoofd') {
    return anderenBezig
      ? { ...basis, houding: 'wacht', zin: 'Wacht op de agents', bord: 'Wacht op aansluiting' }
      : { ...basis, houding: 'koffie', zin: 'Beschikbaar', bord: 'Beschikbaar' };
  }
  if (moment - Date.parse(laatste.tijd) > (laatste.status === 'loopt' ? LOOPT_TOT : STIL_NA)) {
    return { ...basis, houding: 'onbekend', zin: `Stil sinds ${klokTijd(laatste.tijd)}`, bord: 'Onbekend' };
  }
  if (taak.rol === KOERIER)
    return {
      ...basis,
      ...koerierStatus(
        handelingen.findLast(({ soort }) => soort === 'bewaart'),
        moment,
      ),
    };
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
  const iedereen = [...hoofd, ...anderen.filter(({ rol, houding }) => rol !== 'Hulpje' || !['koffie', 'onbekend'].includes(houding))];
  // Eén bron voor het bord én het uitroepteken, zodat die elkaar nooit tegenspreken.
  return iedereen.map((werk) => (vraagtEigenaar(stand, werk.rol, moment) ? { ...werk, bord: 'Vraag aan jou' } : werk));
}

/** Heeft deze agent een vraag die alleen de eigenaar kan beantwoorden? Een wens aan een collega telt niet. */
export function vraagtEigenaar(stand: Stand, rol: string, moment: number): boolean {
  const verslag = laatsteVerslag(stand, rol, moment);
  return verslag?.voor === 'eigenaar' && verslag.nodig !== '';
}

/** Rommel die op dat moment al ontdekt en nog niet opgelost was. */
export const rommelOp = (stand: Stand, moment: number) =>
  stand.problemen.filter(
    ({ eerstGezien, opgelostOp }) => Date.parse(eerstGezien) <= moment && (!opgelostOp || Date.parse(opgelostOp) > moment),
  );
