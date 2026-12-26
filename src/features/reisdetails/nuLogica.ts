import { minutenTussen } from '@/lib/nederlandseTijd';
import type { Etappe, Reis } from '@/services/ov/types';

/** Waar je nu bent in je reis, en de rit waar het om gaat. */
export type Reisfase =
  | { soort: 'vertrek'; etappe: Etappe; minuten: number }
  | { soort: 'rijden'; etappe: Etappe; minuten: number }
  | { soort: 'overstap'; etappe: Etappe; vorige: Etappe; minuten: number };

/** Eerder dan dit heb je aan "nu" nog niets. */
const VOORUIT_MIN = 120;
const BIJ_STATION_MIN = 20;

/** Geeft null als er nu niets te doen is: te vroeg, al aangekomen, of de reis gaat niet door. */
export function reisfase({ etappes, haalbaar }: Reis, nu: number): Reisfase | null {
  if (!haalbaar) return null;
  const moment = new Date(nu).toISOString();
  const index = etappes.findIndex(({ aankomst }) => Date.parse(aankomst.verwacht) > nu);
  const etappe = etappes[index];
  if (!etappe || etappe.vervalt) return null;
  if (Date.parse(etappe.vertrek.verwacht) <= nu) {
    return { soort: 'rijden', etappe, minuten: minutenTussen(moment, etappe.aankomst.verwacht) };
  }
  const minuten = minutenTussen(moment, etappe.vertrek.verwacht);
  const vorige = etappes[index - 1];
  if (vorige) return { soort: 'overstap', etappe, vorige, minuten };
  return minuten <= VOORUIT_MIN ? { soort: 'vertrek', etappe, minuten } : null;
}

/** Vlak voor vertrek ben je op of bij het station, en wil je vooral weten waar je heen moet. */
export const bijStation = ({ soort, minuten, etappe }: Reisfase) =>
  soort === 'vertrek' && minuten <= BIJ_STATION_MIN && etappe.vertrek.spoor !== null;

/** Kort en in gewone taal: wat moet je nu doen? */
export function faseTekst(fase: Reisfase): { kop: string; actie: string } {
  const { etappe, minuten } = fase;
  const tijd = minuten < 1 ? 'nu' : `over ${minuten} min`;
  const { vertrek, aankomst, uitstapzijde } = etappe;
  if (fase.soort === 'rijden') {
    const kant = uitstapzijde ? ` aan de ${uitstapzijde === 'links' ? 'linkerkant' : 'rechterkant'}` : '';
    return { kop: `Uitstappen ${tijd}`, actie: `${aankomst.halte}${kant}` };
  }
  const zelfde = fase.soort === 'overstap' && fase.vorige.aankomst.spoor === vertrek.spoor;
  const loop = zelfde ? 'Blijf op' : fase.soort === 'overstap' ? 'Loop naar' : 'Vertrek van';
  return { kop: `Je trein gaat ${tijd}`, actie: vertrek.spoor ? `${loop} spoor ${vertrek.spoor}` : 'Spoor nog niet bekend' };
}
