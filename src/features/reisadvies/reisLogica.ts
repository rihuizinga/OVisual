import { dagnaam, dagVan, metHoofdletter, minutenTussen, nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Etappe, Reis, Reisopties, Zoekvraag } from '@/services/ov/types';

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
export function beperkingen({ vervoer, zonderTrappen, extraOverstaptijd }: Reisopties): string[] {
  return [
    zonderTrappen && 'NS zoekt een toegankelijke reis. Controleer zelf of de liften werken.',
    zonderTrappen && vervoer.some((soort) => soort !== 'trein') && 'Bij bus, tram en metro weten we niet of er trappen zijn.',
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
