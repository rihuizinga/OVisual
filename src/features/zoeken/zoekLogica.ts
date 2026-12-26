import { korteDatum } from '@/lib/nederlandseTijd';
import { woorden } from '@/lib/woorden';
import { VERVOERSOORTEN, type Halte, type Moment, type Reisopties, type Vervoersoort, type Zoekvraag } from '@/services/ov/types';

export interface HalteVeld {
  tekst: string;
  /** Leeg zolang de reiziger nog geen halte uit de lijst heeft gekozen. */
  halte: Halte | null;
}

export interface Formulier {
  van: HalteVeld;
  /** Null zolang de reiziger geen tussenstop heeft toegevoegd. */
  via: HalteVeld | null;
  naar: HalteVeld;
  datum: string;
  tijd: string;
  moment: Moment;
  opties: Reisopties;
}

export type Fouten = Partial<Record<'van' | 'via' | 'naar' | 'tijdstip' | 'vervoer', string>>;

export const LEEG_VELD: HalteVeld = { tekst: '', halte: null };

export const STANDAARD_OPTIES: Reisopties = {
  vervoer: [...VERVOERSOORTEN],
  zonderTrappen: false,
  extraOverstaptijd: false,
};

export function wisselVervoer(opties: Reisopties, soort: Vervoersoort): Reisopties {
  const vervoer = VERVOERSOORTEN.filter((s) => opties.vervoer.includes(s) !== (s === soort));
  return { ...opties, vervoer };
}

/** Beschrijft alleen wat afwijkt van de standaard, zodat ingeklapte keuzes zichtbaar blijven. */
export function vatOptiesSamen({ vervoer, zonderTrappen, extraOverstaptijd }: Reisopties): string {
  const uit = VERVOERSOORTEN.filter((soort) => !vervoer.includes(soort));
  let vervoerTekst = uit.length > 0 && `zonder ${uit.join(' en ')}`;
  if (vervoer.length === 1) vervoerTekst = `alleen ${vervoer[0]}`;
  if (vervoer.length === 0) vervoerTekst = 'geen vervoermiddel gekozen';
  return [vervoerTekst, zonderTrappen && 'zonder trappen', extraOverstaptijd && 'extra overstaptijd']
    .filter(Boolean)
    .join(', ');
}

/** Bijvoorbeeld "Aankomst zo 27 dec 09:30". */
export function vatTijdSamen({ datum, tijd, moment }: Formulier): string {
  const dag = datum && korteDatum(datum);
  return [moment === 'aankomst' ? 'Aankomst' : 'Vertrek', dag, tijd].filter(Boolean).join(' ');
}

export function wisselHaltes(formulier: Formulier): Formulier {
  return { ...formulier, van: formulier.naar, naar: formulier.van };
}

/** De halte die precies zo heet als getypt. Heten er meer zo, dan gaat een station voor; anders moet de reiziger kiezen. */
export function preciesDeze(tekst: string, haltes: Halte[]): Halte | null {
  const getypt = woorden(tekst).join(' ');
  const zelfde = haltes.filter(({ naam }) => woorden(naam).join(' ') === getypt);
  const stations = zelfde.filter(({ soorten }) => soorten.includes('trein'));
  const over = stations.length > 0 ? stations : zelfde;
  return over.length === 1 ? over[0]! : null;
}

function halteFout({ tekst, halte }: HalteVeld, leeg: string): string | undefined {
  if (halte) return undefined;
  return tekst.trim() ? 'Kies een halte uit de lijst.' : leeg;
}

function viaFout({ van, via, naar }: Formulier): string | undefined {
  if (!via) return undefined;
  const zelfde = via.halte && [van.halte?.id, naar.halte?.id].includes(via.halte.id);
  return zelfde
    ? 'Kies een andere halte dan je vertrekpunt of bestemming.'
    : halteFout(via, 'Kies een tussenstop of haal dit veld weg.');
}

function tijdstipFout({ datum, tijd }: Formulier, vandaag: string): string | undefined {
  if (!datum || !tijd) return 'Vul een datum en tijd in.';
  return datum < vandaag ? 'Deze dag is al geweest. Kies vandaag of later.' : undefined;
}

export function controleer(formulier: Formulier, vandaag: string): { zoekvraag: Zoekvraag } | { fouten: Fouten } {
  const { van, via, naar, datum, tijd, moment, opties } = formulier;
  const zelfde = van.halte && van.halte.id === naar.halte?.id;

  const fouten: Fouten = {
    van: halteFout(van, 'Vul in waar je vertrekt.'),
    via: viaFout(formulier),
    naar: zelfde ? 'Kies een andere halte dan je vertrekpunt.' : halteFout(naar, 'Vul in waar je naartoe gaat.'),
    tijdstip: tijdstipFout(formulier, vandaag),
    vervoer: opties.vervoer.length > 0 ? undefined : 'Kies minstens één vervoermiddel.',
  };

  if (!van.halte || !naar.halte || Object.values(fouten).some(Boolean)) return { fouten };
  return {
    zoekvraag: { van: van.halte, via: via?.halte ?? null, naar: naar.halte, datum, tijd, moment, opties },
  };
}
