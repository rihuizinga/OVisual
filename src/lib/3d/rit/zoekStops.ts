import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Halte, Reis, Stopmoment, Vertrek, Zoekvraag } from '@/services/ov/types';
import { stopsVanEtappe } from './dienstregeling';

/** Wat we nodig hebben van `ovService`. */
export interface Reisbron {
  zoekHaltes: (tekst: string) => Promise<Halte[]>;
  planReis: (vraag: Zoekvraag) => Promise<Reis[]>;
}

const OPTIES = { vervoer: ['trein' as const], zonderTrappen: false, extraOverstaptijd: false };

/**
 * Alle stops van een trein vanaf dit station, met spoor en tijd: we plannen een reis naar zijn eindpunt en zoeken daarin dezelfde rit.
 * Null als die er niet bij zit; dan weten we niet waar de trein stopt.
 */
export async function zoekStops(bron: Reisbron, van: Halte, vertrek: Vertrek): Promise<Stopmoment[] | null> {
  const naam = vertrek.bestemming.toLowerCase();
  const haltes = await bron.zoekHaltes(vertrek.bestemming);
  const naar = haltes.find((halte) => halte.soorten.includes('trein') && halte.naam.toLowerCase() === naam);
  if (!naar) return null;
  const reizen = await bron.planReis({
    van, via: null, naar, ...nederlandseTijd(new Date(vertrek.gepland)), moment: 'vertrek', opties: OPTIES,
  });
  const etappe = reizen.flatMap(({ etappes }) => etappes).find(({ ritnummer, vertrek: begin }) =>
    ritnummer === vertrek.rit && begin.halteId === van.id);
  return etappe && !etappe.vervalt ? stopsVanEtappe(etappe) : null;
}
