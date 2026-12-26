import { dagnaam, dagVan, metHoofdletter, minutenTussen, nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Etappe, Reis, Reisopties, Zoekvraag } from '@/services/ov/types';

const MINUUT_MS = 60_000;
/** Komt de eerste reis later dan dit, dan kan er nog een eerdere zijn. */
const EERDER_MIN = 30;

export interface Overstap {
  halte: string;
  minuten: number;
}

export const ritten = (reis: Reis): Etappe[] => reis.etappes.filter((etappe) => etappe.soort !== 'lopen');

export function overstappen(reis: Reis): Overstap[] {
  return ritten(reis)
    .slice(1)
    .map((volgende, i) => ({
      halte: volgende.vertrek.halte,
      minuten: minutenTussen(ritten(reis)[i]!.aankomst.verwacht, volgende.vertrek.verwacht),
    }));
}

/** Eerlijk melden welke wensen de huidige databron nog niet (helemaal) aankan. */
export function beperkingen({ zonderTrappen, extraOverstaptijd }: Reisopties, metAnderVervoer: boolean): string[] {
  return [
    zonderTrappen && 'NS zoekt een reis zonder trappen. Of de liften nu werken, weten we niet.',
    zonderTrappen && metAnderVervoer && 'Bij bus, tram en metro weten we niet of er trappen zijn.',
    extraOverstaptijd && 'Gezocht met 10 minuten extra overstaptijd.',
  ].filter((tekst) => typeof tekst === 'string');
}

/** "Morgen, vertrek 08:00". Zonder dag als het om vandaag gaat. */
export function vatVraagSamen({ via, datum, tijd, moment }: Pick<Zoekvraag, 'via' | 'datum' | 'tijd' | 'moment'>, nu: number): string {
  return metHoofdletter([dagnaam(datum, nu), via && `via ${via.naam}`, `${moment} ${tijd}`].filter(Boolean).join(', '));
}

/** De dag van een reis die niet op de gezochte dag vertrekt, bijvoorbeeld na middernacht. */
export function andereDag({ etappes }: Reis, gezocht: string, nu: number): string | null {
  const { gepland } = etappes[0]!.vertrek;
  if (!gepland || nederlandseTijd(new Date(gepland)).datum === gezocht) return null;
  return metHoofdletter(dagVan(gepland, nu) || 'vandaag');
}

export interface Verdeling {
  gaan: Reis[];
  gaanNiet: Reis[];
  /** Waarom reizen vervallen, in de woorden van de vervoerder. Null als niemand het meldt. */
  oorzaak: string | null;
}

/** Wat rijdt eerst; de rest apart, met de oorzaak die het vaakst genoemd wordt. */
export function verdeel(reizen: Reis[]): Verdeling {
  const gaanNiet = reizen.filter(({ haalbaar }) => !haalbaar);
  const oorzaken = gaanNiet.flatMap(({ oorzaak }) => oorzaak ?? []);
  const keer = (tekst: string) => oorzaken.filter((oorzaak) => oorzaak === tekst).length;
  const [oorzaak = null] = [...new Set(oorzaken)].sort((a, b) => keer(b) - keer(a));
  return { gaan: reizen.filter(({ haalbaar }) => haalbaar), gaanNiet, oorzaak };
}

export type Richting = 'eerder' | 'later';

/** Dezelfde vraag, net na de laatste reis of net voor de eerste. */
export function verschuif(zoekvraag: Zoekvraag, reizen: Reis[], richting: Richting): Zoekvraag {
  const later = richting === 'later';
  const tijden = reizen.map(({ etappes }) => Date.parse(later ? etappes[0]!.vertrek.gepland : etappes.at(-1)!.aankomst.gepland));
  const moment = later ? Math.max(...tijden) + MINUUT_MS : Math.min(...tijden) - MINUUT_MS;
  return { ...zoekvraag, ...nederlandseTijd(new Date(moment)), moment: later ? 'vertrek' : 'aankomst' };
}

/** Voor nu is alles al weg; eerder zoeken heeft dan geen zin. */
export function kanEerder(reizen: Reis[], nu: number): boolean {
  const ruimte = nu + EERDER_MIN * MINUUT_MS;
  return reizen.length > 0 && reizen.every(({ etappes }) => Date.parse(etappes[0]!.vertrek.verwacht) > ruimte);
}

export const nogNietWeg = (reizen: Reis[], nu: number) => reizen.filter(({ etappes }) => Date.parse(etappes[0]!.vertrek.verwacht) >= nu);
