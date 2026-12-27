import { feestdag } from '@/lib/tijd/feestdagen';
import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Drukte, Weer } from '@/services/ov/types';
import type { Feest, Gebeurtenis, Houding, Nabij, Plek, Slot, Slots, Spullen, Voorwaarden, Weersoort, Zwartgang } from './typen';

/** Echte gegevens van nu. Laat weg wat je niet zeker weet. */
export interface Omgeving {
  moment: Date;
  plek: Plek;
  station?: { code: string; naam: string };
  bestemming?: string;
  /** Van de trein waar dit over gaat: het spoor, en de verwachte vertrektijd als `14:07`. */
  spoor?: string;
  vertrek?: string;
  volgendeStop?: string;
  weer?: Weer | null;
  drukte?: Drukte;
  /** Vertraging van de trein waar dit over gaat, in minuten. Weglaten als die onbekend is; 0 is op tijd. */
  vertragingMin?: number;
  /** Oorzaak zoals de vervoerder die meldt, bijvoorbeeld "een defecte trein". */
  oorzaak?: string | null;
  uitval?: boolean;
  /** Wat er nu echt te zien is, binnen een paar meter. */
  gebeurt?: readonly Gebeurtenis[];
  /** Hoort bij `zwartrijden`. */
  hoe?: Zwartgang;
  bij?: readonly Nabij[];
  /** Waar de kat van Delft vandaag zit, zoals "op de Markt". Weglaten als ze er niet is. */
  kat?: string;
  /** Weglaten buiten de trein. */
  rijdt?: boolean;
  ingecheckt?: boolean;
  /** Van degene die praat. */
  houding?: Houding;
  heeft?: readonly Spullen[];
  /** Of jij zelf zit, staat of loopt. */
  speler?: Houding;
}

const STORM = 17.2;
const MINUTEN_ROND_SIRENE = 20;

export function weersoorten(weer: Weer | null | undefined): Weersoort[] {
  if (!weer) return [];
  const { neerslag, mist, wind, temperatuur, bewolking } = weer;
  const soorten: [Weersoort, boolean][] = [
    ['regen', neerslag === 'regen'],
    ['sneeuw', neerslag === 'sneeuw'],
    ['mist', mist],
    ['wind', wind >= 10],
    ['storm', wind >= STORM],
    ['warm', temperatuur >= 25],
    ['koud', temperatuur <= 3],
    ['zon', neerslag === 'geen' && !mist && bewolking < 0.4],
  ];
  return soorten.filter(([, klopt]) => klopt).map(([soort]) => soort);
}

const tussen = (waarde: number, van: number, tot: number) =>
  van <= tot ? waarde >= van && waarde < tot : waarde >= van || waarde < tot;

function kalender(moment: Date) {
  const { datum, tijd } = nederlandseTijd(moment);
  const dag = new Date(`${datum}T12:00:00Z`).getUTCDay();
  const jaarwisseling: Record<string, Feest> = { '12-31': 'oudjaar', '01-01': 'nieuwjaar' };
  const feest: Feest | null = feestdag(moment.getTime()) ?? jaarwisseling[datum.slice(5)] ?? null;
  const [uren = 0, minuten = 0] = tijd.split(':').map(Number);
  const sirene = dag === 1 && Number(datum.slice(8)) <= 7 && Math.abs(uren * 60 + minuten - 12 * 60) <= MINUTEN_ROND_SIRENE;
  return { tijd, uur: Number(tijd.slice(0, 2)), maand: Number(datum.slice(5, 7)), dag, weekend: dag === 0 || dag === 6, feest, sirene };
}

/** Of een gesprek nu past. `afgerond` zijn de gesprekken die je met deze persoon hebt afgemaakt. */
export function past(als: Voorwaarden | undefined, nu: Omgeving, afgerond: readonly string[] = []): boolean {
  if (!als) return true;
  const { uur, maand, dag, weekend, feest, sirene } = kalender(nu.moment);
  const weer = weersoorten(nu.weer);
  return [
    !als.station || (nu.station !== undefined && als.station.includes(nu.station.code)),
    !als.plek || als.plek.includes(nu.plek),
    !als.uur || tussen(uur, ...als.uur),
    !als.maand || tussen(maand, als.maand[0], (als.maand[1] % 12) + 1),
    als.weekend === undefined || als.weekend === weekend,
    !als.dag || als.dag.includes(dag),
    !als.weer || als.weer.some((soort) => weer.includes(soort)),
    als.trein === undefined || als.trein === Boolean(nu.bestemming && nu.spoor && nu.vertrek),
    als.vertraging === undefined || (nu.vertragingMin !== undefined && als.vertraging === nu.vertragingMin > 0),
    als.uitval === undefined || als.uitval === nu.uitval,
    als.sirene === undefined || als.sirene === sirene,
    !als.gebeurt || (nu.gebeurt?.includes(als.gebeurt) ?? false),
    !als.hoe || als.hoe === nu.hoe,
    !als.bij || (nu.bij?.includes(als.bij) ?? false),
    als.kat === undefined || als.kat === Boolean(nu.kat),
    als.rijdt === undefined || als.rijdt === nu.rijdt,
    als.ingecheckt === undefined || als.ingecheckt === nu.ingecheckt,
    !als.houding || (nu.houding !== undefined && als.houding.includes(nu.houding)),
    !als.speler || als.speler === nu.speler,
    !als.heeft || (nu.heeft?.includes(als.heeft) ?? false),
    !als.drukte || (nu.drukte !== undefined && nu.drukte !== 'onbekend' && als.drukte.includes(nu.drukte)),
    !als.feest || als.feest === feest,
    !als.na || afgerond.includes(als.na),
  ].every(Boolean);
}

export const SLOTS: readonly Slot[] = [
  'station', 'bestemming', 'spoor', 'vertrek', 'tijd', 'weer', 'volgendeStop', 'temperatuur', 'minuten', 'oorzaak', 'kat',
];

export function slotsVan(nu: Omgeving): Slots {
  const alles: Record<Slot, string | undefined> = {
    station: nu.station?.naam,
    bestemming: nu.bestemming,
    spoor: nu.spoor,
    vertrek: nu.vertrek,
    tijd: kalender(nu.moment).tijd,
    weer: nu.weer?.omschrijving.toLowerCase(),
    volgendeStop: nu.volgendeStop,
    temperatuur: nu.weer ? String(Math.round(nu.weer.temperatuur)) : undefined,
    minuten: nu.vertragingMin ? String(nu.vertragingMin) : undefined,
    oorzaak: nu.oorzaak?.toLowerCase(),
    kat: nu.kat,
  };
  return Object.fromEntries(Object.entries(alles).filter(([, waarde]) => waarde)) as Slots;
}

/** Vult echte gegevens in, of geeft null als er iets ontbreekt: dan zegt niemand deze zin. */
export function vulIn(tekst: string, slots: Slots): string | null {
  let compleet = true;
  const zin = tekst.replace(/\{(\w+)\}/g, (_, naam: string) => {
    const waarde = slots[naam as Slot];
    if (!waarde) compleet = false;
    return waarde ?? '';
  });
  return compleet ? zin : null;
}
