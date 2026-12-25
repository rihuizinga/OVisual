import type { Halte, Moment, Zoekvraag } from '@/services/ov/types';

export interface HalteVeld {
  tekst: string;
  /** Leeg zolang de reiziger nog geen halte uit de lijst heeft gekozen. */
  halte: Halte | null;
}

export interface Formulier {
  van: HalteVeld;
  naar: HalteVeld;
  datum: string;
  tijd: string;
  moment: Moment;
}

export type Fouten = Partial<Record<'van' | 'naar' | 'tijdstip', string>>;

export const LEEG_VELD: HalteVeld = { tekst: '', halte: null };

export function wisselHaltes(formulier: Formulier): Formulier {
  return { ...formulier, van: formulier.naar, naar: formulier.van };
}

function halteFout({ tekst, halte }: HalteVeld, leeg: string): string | undefined {
  if (halte) return undefined;
  return tekst.trim() ? 'Kies een halte uit de lijst.' : leeg;
}

export function controleer(formulier: Formulier): { zoekvraag: Zoekvraag } | { fouten: Fouten } {
  const { van, naar, datum, tijd, moment } = formulier;

  if (van.halte && naar.halte && van.halte.id !== naar.halte.id && datum && tijd) {
    return { zoekvraag: { van: van.halte, naar: naar.halte, datum, tijd, moment } };
  }

  const zelfde = van.halte && van.halte.id === naar.halte?.id;
  const mogelijk: Fouten = {
    van: halteFout(van, 'Vul in waar je vertrekt.'),
    naar: zelfde ? 'Kies een andere halte dan je vertrekpunt.' : halteFout(naar, 'Vul in waar je naartoe gaat.'),
    tijdstip: datum && tijd ? undefined : 'Vul een datum en tijd in.',
  };
  return { fouten: mogelijk };
}
