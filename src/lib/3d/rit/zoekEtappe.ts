import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Etappe, Halte, Reis, Vertrek, Zoekvraag } from '@/services/ov/types';

/** Wat we nodig hebben van `ovService`. */
export interface Reisbron {
  zoekHaltes: (tekst: string) => Promise<Halte[]>;
  planReis: (vraag: Zoekvraag) => Promise<Reis[]>;
}

const OPTIES = { vervoer: ['trein' as const], zonderTrappen: false, extraOverstaptijd: false };

/** Op het vertrekbord staat "Schiedam C." voor Schiedam Centrum en "Utrecht C." voor Utrecht Centraal. */
async function zoekStation(bron: Reisbron, naam: string): Promise<Halte | undefined> {
  const kort = naam.toLowerCase().endsWith(' c.');
  const zoek = kort ? naam.slice(0, -3) : naam;
  const past = (halte: string) => (kort ? halte.startsWith(`${zoek.toLowerCase()} c`) : halte === zoek.toLowerCase());
  return (await bron.zoekHaltes(zoek)).find(({ soorten, naam: halte }) => soorten.includes('trein') && past(halte.toLowerCase()));
}

/**
 * De rit van een trein vanaf dit station, met stops, sporen en tijden: we plannen een reis en zoeken daarin dezelfde rit. Eerst naar
 * zijn eindpunt. Is een andere trein daar sneller, dan noemt de planner deze niet, en proberen we zijn eerste stop. Null als hij er niet
 * bij zit.
 */
export async function zoekEtappe(bron: Reisbron, van: Pick<Halte, 'id'>, vertrek: Vertrek): Promise<Etappe | null> {
  for (const naam of new Set([vertrek.bestemming, ...vertrek.via.slice(0, 1)])) {
    const naar = await zoekStation(bron, naam);
    if (!naar) continue;
    const reizen = await bron.planReis({
      van: { naam: '', toelichting: null, soorten: ['trein'], ...van }, via: null, naar,
      ...nederlandseTijd(new Date(vertrek.gepland)), moment: 'vertrek', opties: OPTIES,
    });
    const etappe = reizen.flatMap(({ etappes }) => etappes).find(({ ritnummer, vertrek: begin }) =>
      ritnummer === vertrek.rit && begin.halteId === van.id);
    if (etappe) return etappe.vervalt ? null : etappe;
  }
  return null;
}
