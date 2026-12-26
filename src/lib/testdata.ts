import type { Etappe, Reis, Stopmoment } from '@/services/ov/types';

/** Bouwstenen voor tests; niet gebruiken in schermen. */
export function maakStop(halte: string, tijd: string, extra: Partial<Stopmoment> = {}): Stopmoment {
  const iso = `2026-12-26T${tijd}:00.000Z`;
  const halteId = halte.slice(0, 3).toUpperCase();
  return { halteId, halte, gepland: iso, verwacht: iso, spoor: '5', spoorGewijzigd: false, plek: null, ...extra };
}

export function maakEtappe(vertrek: Stopmoment, aankomst: Stopmoment, extra: Partial<Etappe> = {}): Etappe {
  return {
    soort: 'trein', naam: 'Intercity', ritnummer: '1234',  vervoerder: 'NS', richting: aankomst.halte, vervalt: false,
    lijn: null, pad: [], meters: null, drukte: 'rustig', vertrek, aankomst, tussenstops: [], uitstapzijde: null, ...extra,
  };
}

export function maakReis(etappes: Etappe[], extra: Partial<Reis> = {}): Reis {
  const overstappen = etappes.length - 1;
  return { id: 'reis', haalbaar: true, melding: null, oorzaak: null, overstappen, duurMinuten: 60, drukte: 'rustig', etappes, ...extra };
}
