import { minutenTussen } from '@/lib/nederlandseTijd';
import type { Etappe, Reis } from '@/services/ov/types';
import { isLopen } from './reisdelen';

/** Waar je nu bent in je reis, en de rit waar het om gaat. */
export type Reisfase =
  /** Tijd om van huis te gaan; `minuten` tot je moet lopen. */
  | { soort: 'lopen'; loop: Etappe; etappe: Etappe; minuten: number }
  | { soort: 'vertrek'; etappe: Etappe; minuten: number }
  | { soort: 'rijden'; etappe: Etappe; minuten: number }
  | { soort: 'overstap'; etappe: Etappe; vorige: Etappe; minuten: number };

/** Eerder dan dit heb je aan "nu" nog niets. */
const VOORUIT_MIN = 120;
const BIJ_STATION_MIN = 20;
/** Deuren gaan op de minuut dicht, niet op de seconde: wie rent wil het spoor nog zien. */
const NOG_EVEN_MS = 60_000;

/** Geeft null als er nu niets te doen is: te vroeg, al aangekomen, of de reis gaat niet door. */
export function reisfase({ etappes: alles, haalbaar }: Reis, nu: number): Reisfase | null {
  if (!haalbaar) return null;
  const etappes = alles.filter((etappe) => !isLopen(etappe));
  const moment = new Date(nu).toISOString();
  const index = etappes.findIndex(({ aankomst }) => Date.parse(aankomst.verwacht) > nu);
  const etappe = etappes[index];
  if (!etappe || etappe.vervalt) return null;
  if (Date.parse(etappe.vertrek.verwacht) + NOG_EVEN_MS <= nu) {
    return { soort: 'rijden', etappe, minuten: minutenTussen(moment, etappe.aankomst.verwacht) };
  }
  const minuten = minutenTussen(moment, etappe.vertrek.verwacht);
  const vorige = etappes[index - 1];
  if (vorige) return { soort: 'overstap', etappe, vorige, minuten };
  if (minuten > VOORUIT_MIN) return null;
  const loop = alles[0]!;
  if (isLopen(loop) && Date.parse(loop.aankomst.verwacht) > nu) {
    return { soort: 'lopen', loop, etappe, minuten: minutenTussen(moment, loop.vertrek.verwacht) };
  }
  return { soort: 'vertrek', etappe, minuten };
}

/** Vlak voor vertrek ben je op of bij het station, en wil je vooral weten waar je heen moet. */
export const bijStation = ({ soort, minuten, etappe }: Reisfase) =>
  soort === 'vertrek' && etappe.soort === 'trein' && minuten <= BIJ_STATION_MIN && etappe.vertrek.spoor !== null;

/** Kort en in gewone taal: wat moet je nu doen? */
export function faseTekst(fase: Reisfase): { kop: string; actie: string } {
  const { etappe, minuten } = fase;
  const tijd = minuten < 1 ? 'nu' : `over ${minuten} min`;
  const { vertrek, aankomst, uitstapzijde } = etappe;
  if (fase.soort === 'rijden') {
    const kant = uitstapzijde ? ` aan de ${uitstapzijde === 'links' ? 'linkerkant' : 'rechterkant'}` : '';
    return { kop: `Uitstappen ${tijd}`, actie: `${aankomst.halte}${kant}` };
  }
  if (fase.soort === 'lopen') {
    return { kop: `Ga ${tijd} lopen`, actie: `Naar ${vertrek.halte}` };
  }
  const kop = `Je ${etappe.soort} gaat ${tijd}`;
  if (etappe.soort !== 'trein') return { kop, actie: `${etappe.naam} ${etappe.lijn?.nummer ?? ''} vanaf ${vertrek.halte}` };
  const zelfde = fase.soort === 'overstap' && fase.vorige.aankomst.spoor === vertrek.spoor;
  const loop = zelfde ? 'Blijf op' : fase.soort === 'overstap' ? 'Loop naar' : 'Vertrek van';
  return { kop, actie: vertrek.spoor ? `${loop} spoor ${vertrek.spoor}` : 'Spoor nog niet bekend' };
}
