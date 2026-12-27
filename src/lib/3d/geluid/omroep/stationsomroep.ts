import { minutenTussen } from '@/lib/nederlandseTijd';
import type { Drukte, Vertrek, Vertrekreden } from '@/services/ov/types';
import { minuten, opsomming, stationsnaam, tweevoud, type Taal } from './uitspraak';

export type Omroepplek = 'station' | 'trein';

/** Eén omroepbericht. De woorden zijn van ons; de feiten komen altijd uit de bron. */
export interface Omroep {
  plek: Omroepplek;
  /** Nieuwer nieuws over hetzelfde onderwerp vervangt een bericht dat nog wacht. */
  onderwerp: string;
  /** Voor in beeld, met cijfers. */
  tekst: string;
  /** Voor de stem, met alles in woorden. */
  spraak: string;
  /** Hoger gaat voor. */
  belang: number;
  /** Na dit moment heeft het geen zin meer. */
  tot?: number;
  /** Alleen als hierna een grapje mag: nooit bij een storing, uitval of veel vertraging. */
  grap?: Grapmoment;
}

export interface Grapmoment {
  bij: 'welkom' | 'onderweg' | 'aankomst' | 'station';
  /** Code van het station waar het om gaat. In de trein is dat bij aankomst het volgende station. */
  station?: string;
  /** Minuten te laat; een beetje mag. */
  laat: number;
  drukte?: Drukte;
}

/** Vanaf zoveel minuten vertraging maakt niemand meer grapjes. */
const GEEN_GRAP_MIN = 5;
export const grapmoment = (moment: Grapmoment): Grapmoment | undefined => (moment.laat < GEEN_GRAP_MIN ? moment : undefined);

const [UITVAL, WIJZIGING, BINNEN, VERTREK, VERTRAGING, KLAAR] = [5, 4, 4, 3, 2, 1];
const MIN_VERTRAGING = 3;
const MAX_VIA = 4;
const REDEN: Record<Vertrekreden, string> = { werk: ' vanwege werkzaamheden', storing: ' door een storing' };
/** Zo ver vooruit is het nieuws nuttig, in minuten voor vertrek. */
const [UITVAL_VOORAF, NIEUWS_VOORAF] = [30, 20];

/** NS noemt soms geen soort of bestemming; dan noemen wij die ook niet. */
const bekend = (tekst: string | null) => Boolean(tekst) && tekst !== 'Onbekend';

/** "de Intercity" of "de stoptrein van Arriva". */
export function treinnaam({ naam, vervoerder }: { naam: string; vervoerder: string | null }): string {
  const soort = (naam || 'trein').replace(/^(Trein|Stoptrein|Sneltrein|Bus|Snelbus)\b/, (woord) => woord.toLowerCase())
    .replace(/i\.p\.v\.\s*/i, 'in plaats van de ');
  const eigen = !vervoerder || /^(NS|NS Int.*|Eurostar)$/i.test(vervoerder) || soort.includes(vervoerder);
  return eigen ? soort : `${soort} van ${vervoerder}`;
}

/** Tussenstations zonder dubbele en zonder de bestemming zelf. */
function viaLijst({ via, bestemming }: Vertrek): string[] {
  const eind = stationsnaam(bestemming);
  return [...new Set(via.map(stationsnaam))].filter((naam) => naam !== eind).slice(0, MAX_VIA);
}

function kop(vertrek: Vertrek, taal: Taal, metTijd = true): string {
  const naar = bekend(vertrek.bestemming) ? ` naar ${taal.station(vertrek.bestemming)}` : '';
  return `${treinnaam(vertrek)}${naar}${metTijd ? ` van ${taal.tijd(vertrek.gepland)}` : ''}`;
}

function viaZin(vertrek: Vertrek, taal: Taal): string {
  const via = viaLijst(vertrek).map(taal.station);
  return via.length > 0 ? `, via ${opsomming(via)}` : '';
}

const opSpoor = ({ spoor }: Vertrek, taal: Taal, woord = 'op') => (spoor ? ` ${woord} ${taal.spoor(spoor)}` : '');

function maak(vertrek: Vertrek, belang: number, schrijf: (taal: Taal) => string): Omroep {
  const speling = vertrek.vervalt ? 5 : 1;
  const tot = Date.parse(vertrek.verwacht) + speling * 60_000;
  return { plek: 'station', onderwerp: `rit:${vertrek.rit}`, belang, tot, ...tweevoud(schrijf) };
}

export function vertragingVan({ gepland, verwacht }: { gepland: string; verwacht: string }): number {
  return Math.max(0, minutenTussen(gepland, verwacht));
}

/** Alles loopt zoals het hoort; dan mag er een grapje achteraan. */
function maakGewoon(vertrek: Vertrek, belang: number, schrijf: (taal: Taal) => string): Omroep {
  const mag = !vertrek.vervalt && vertrek.reden !== 'storing';
  return { ...maak(vertrek, belang, schrijf), grap: mag ? grapmoment({ bij: 'station', laat: vertragingVan(vertrek) }) : undefined };
}

/** Alleen als de trein op dit moment ook echt binnenrijdt; dat weet de wereld, niet het vertrekbord. */
export function rijdtBinnen(vertrek: Vertrek): Omroep {
  return maakGewoon(vertrek, BINNEN, (taal) => {
    const plek = vertrek.spoor ? `Op ${taal.spoor(vertrek.spoor)} komt` : 'Zo dadelijk komt';
    return `${plek} de ${kop(vertrek, taal, false)} binnen${viaZin(vertrek, taal)}. Blijft u achter de witte lijn tot de trein stilstaat.`;
  });
}

/** Zonder tijd is het korter; dat past als je al naast de trein staat. */
export function staatKlaar(vertrek: Vertrek, metTijd = true): Omroep {
  return maakGewoon(vertrek, KLAAR, (taal) =>
    `De trein${opSpoor(vertrek, taal)} is de ${kop(vertrek, taal, metTijd)}${viaZin(vertrek, taal)}.`);
}

export function vertrekt(vertrek: Vertrek): Omroep {
  return maak(vertrek, VERTREK, (taal) =>
    `De ${kop(vertrek, taal, false)} vertrekt zo${opSpoor(vertrek, taal, 'van')}. Wilt u instappen? De deuren gaan bijna dicht.`);
}

export function vertraagd(vertrek: Vertrek): Omroep {
  const reden = vertrek.reden ? REDEN[vertrek.reden] : '';
  return maak(vertrek, VERTRAGING, (taal) =>
    `Dames en heren, de ${kop(vertrek, taal)} vertrekt${reden} ongeveer ${minuten(vertragingVan(vertrek))} later`
    + `${opSpoor(vertrek, taal, 'van')}.`);
}

export function valtUit(vertrek: Vertrek): Omroep {
  const reden = vertrek.reden ? REDEN[vertrek.reden] : '';
  return maak(vertrek, UITVAL, (taal) =>
    `Dames en heren, de ${kop(vertrek, taal)} rijdt${reden} niet. Kijk op de borden of in de app voor een andere reis.`);
}

export function anderSpoor(vertrek: Vertrek): Omroep {
  const laat = vertragingVan(vertrek);
  return maak(vertrek, WIJZIGING, (taal) =>
    `Let op, een ander spoor. De ${kop(vertrek, taal)} vertrekt vandaag${opSpoor(vertrek, taal, 'van')}`
    + `${laat >= MIN_VERTRAGING ? `, ongeveer ${minuten(laat)} later dan gepland` : ''}.`);
}

/** Wat er volgens het vertrekbord nu te melden is over deze trein; null als alles gewoon loopt. */
export function omroepVoor(vertrek: Vertrek, nu: number): Omroep | null {
  const nog = (Date.parse(vertrek.verwacht) - nu) / 60_000;
  if (!Number.isFinite(nog) || nog < 0) return null;
  if (vertrek.vervalt) return nog <= UITVAL_VOORAF ? valtUit(vertrek) : null;
  if (vertrek.opStation && nog <= 1) return vertrekt(vertrek);
  if (vertrek.spoorGewijzigd && vertrek.spoor && nog <= NIEUWS_VOORAF) return anderSpoor(vertrek);
  if (vertragingVan(vertrek) >= MIN_VERTRAGING && nog <= NIEUWS_VOORAF) return vertraagd(vertrek);
  return vertrek.opStation ? staatKlaar(vertrek) : null;
}

/** Berichten voor het hele vertrekbord, het belangrijkste eerst. */
export function stationsomroepen(vertrekken: readonly Vertrek[], nu: number): Omroep[] {
  return vertrekken.map((vertrek) => omroepVoor(vertrek, nu)).filter((omroep) => omroep !== null)
    .sort((a, b) => b.belang - a.belang || (a.tot ?? 0) - (b.tot ?? 0));
}
