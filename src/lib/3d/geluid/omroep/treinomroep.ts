import { klok } from '@/lib/nederlandseTijd';
import type { Etappe, Stopmoment, Vertrek } from '@/services/ov/types';
import { grapmoment, treinnaam, vertragingVan, type Omroep } from './stationsomroep';
import { minuten, opsomming, stationsnaam, tweevoud, type Taal } from './uitspraak';

const [ZO_AANKOMST, WELKOM, LATER] = [5, 3, 2];
const [MAX_STOPS, MAX_OVERSTAP] = [5, 4];
/** Een overstap die je niet haalt of waar je een half uur op wacht, noemen we niet. */
const [OVERSTAP_VAN_MIN, OVERSTAP_TOT_MIN] = [2, 30];
const MIN_VERTRAGING = 3;

export function groet(iso: string): string {
  const uur = Number(klok(iso).slice(0, 2));
  if (uur < 6) return 'Goedenacht';
  if (uur < 12) return 'Goedemorgen';
  return uur < 18 ? 'Goedemiddag' : 'Goedenavond';
}

function maak(onderwerp: string, belang: number, schrijf: (taal: Taal) => string, tot?: number): Omroep {
  return { plek: 'trein', onderwerp, belang, tot, ...tweevoud(schrijf) };
}

/** Eindpunt van de trein zelf; dat kan verder zijn dan waar jij uitstapt. */
const eindpuntVan = ({ richting, aankomst }: Etappe) => richting ?? aankomst.halte;

export function welkom(etappe: Etappe): Omroep {
  const grap = grapmoment({ bij: 'welkom', station: etappe.vertrek.halteId, laat: vertragingVan(etappe.vertrek), drukte: etappe.drukte });
  const omroep = maak(`welkom:${etappe.ritnummer ?? etappe.vertrek.gepland}`, WELKOM, (taal) => {
    const stops = [...etappe.tussenstops, etappe.aankomst].map(({ halte }) => taal.station(halte));
    const eind = taal.station(eindpuntVan(etappe));
    const onderweg = [...new Set(stops)].filter((naam) => naam !== eind).slice(0, MAX_STOPS);
    const stopzin = onderweg.length > 0 ? ` We stoppen onder meer in ${opsomming(onderweg)}.` : '';
    return `${groet(etappe.vertrek.verwacht)} en welkom in de ${treinnaam(etappe)} naar ${eind}.${stopzin} Een prettige reis.`;
  });
  return { ...omroep, grap };
}

/** Echte vertrekken die je haalt, per bestemming alleen de eerste. */
export function overstappen(stop: Stopmoment, vertrekken: readonly Vertrek[], eigenRit: string | null): Vertrek[] {
  const aankomst = Date.parse(stop.verwacht);
  const gezien = new Set<string>();
  return [...vertrekken]
    .filter(({ rit, vervalt, verwacht, bestemming }) => {
      const wacht = (Date.parse(verwacht) - aankomst) / 60_000;
      return !vervalt && rit !== eigenRit && bestemming !== 'Onbekend' && wacht >= OVERSTAP_VAN_MIN && wacht <= OVERSTAP_TOT_MIN;
    })
    .sort((a, b) => Date.parse(a.verwacht) - Date.parse(b.verwacht))
    .filter(({ naam, bestemming }) => !gezien.has(`${naam}|${bestemming}`) && gezien.add(`${naam}|${bestemming}`))
    .slice(0, MAX_OVERSTAP);
}

function overstapzin(vertrekken: readonly Vertrek[], taal: Taal): string {
  if (vertrekken.length === 0) return '';
  const delen = vertrekken.map((vertrek) =>
    `de ${treinnaam(vertrek)} naar ${taal.station(vertrek.bestemming)} van ${taal.tijd(vertrek.verwacht)}`
    + `${vertrek.spoor ? ` op ${taal.spoor(vertrek.spoor)}` : ''}`);
  return ` U kunt overstappen op ${opsomming(delen)}.`;
}

export interface Aankomstgegevens {
  /** Het vertrekbord van dit station, voor overstappen. Leeg als we dat niet hebben. */
  vertrekken?: readonly Vertrek[];
}

/** De uitstapzijde weet de bron alleen voor het station waar jij uitstapt. */
export function zoAankomst(etappe: Etappe, stop: Stopmoment, { vertrekken = [] }: Aankomstgegevens = {}): Omroep {
  const zijde = stop.halteId === etappe.aankomst.halteId ? etappe.uitstapzijde : null;
  const laatste = stationsnaam(stop.halte) === stationsnaam(eindpuntVan(etappe));
  const grap = grapmoment({ bij: 'aankomst', station: stop.halteId, laat: vertragingVan(stop) });
  const omroep = maak(`stop:${etappe.ritnummer ?? ''}:${stop.halteId}`, ZO_AANKOMST, (taal) => {
    const kant = zijde ? ` Uitstappen kan aan de ${zijde === 'links' ? 'linkerkant' : 'rechterkant'}.` : '';
    const eind = laatste ? ' Dit is het eindpunt van deze trein. Denkt u bij het uitstappen aan uw spullen?' : '';
    const over = overstapzin(overstappen(stop, vertrekken, etappe.ritnummer), taal);
    return `We komen zo aan in ${taal.station(stop.halte)}.${kant}${over}${eind}`;
  }, Date.parse(stop.verwacht) + 60_000);
  return { ...omroep, grap };
}

/** Null als de trein ongeveer op tijd is. */
export function onderwegVertraagd(etappe: Etappe, stop: Stopmoment): Omroep | null {
  const laat = vertragingVan(stop);
  if (laat < MIN_VERTRAGING) return null;
  return maak(`later:${etappe.ritnummer ?? ''}`, LATER, (taal) =>
    `Dames en heren, we rijden ongeveer ${minuten(laat)} later dan gepland. `
    + `We verwachten om ${taal.tijd(stop.verwacht)} in ${taal.station(stop.halte)} te zijn.`);
}
