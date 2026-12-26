import { dagVan, duur, klok, metHoofdletter, minutenTussen } from '@/lib/nederlandseTijd';
import type { Etappe, Reis, Treinstatus } from '@/services/ov/types';
import { loopminuten } from './reisdelen';

const KRAP_MINUTEN = 5;
const KRAP_NA_LOPEN = 2;
const LIVE_VOOR_MIN = 120;
const LIVE_NA_MIN = 30;

export interface Overstapinfo {
  minuten: number;
  oordeel: 'gemist' | 'krap' | 'ruim';
}

/** Moet je naar een andere halte lopen, dan telt alleen wat er na het lopen overblijft. */
export function overstapinfo(aankomst: Etappe, vertrek: Etappe, loop: Etappe | null = null): Overstapinfo {
  const minuten = minutenTussen(aankomst.aankomst.verwacht, vertrek.vertrek.verwacht);
  const over = loop ? minuten - loopminuten(loop) : minuten;
  return { minuten, oordeel: over < 0 ? 'gemist' : over < (loop ? KRAP_NA_LOPEN : KRAP_MINUTEN) ? 'krap' : 'ruim' };
}

/** "Morgen, 08:18 – 12:30, 4 u 12 min". Zonder dag als je vandaag reist. */
export function vatReisSamen({ etappes, duurMinuten }: Reis, nu: number): string {
  const [begin, eind] = [etappes[0]!.vertrek.verwacht, etappes.at(-1)!.aankomst.verwacht];
  return metHoofdletter([dagVan(begin, nu), `${klok(begin)} – ${klok(eind)}`, duur(duurMinuten)].filter(Boolean).join(', '));
}

/** Live volgen heeft pas zin rond het vertrek. */
export function isLive(vertrek: string, nu: number): boolean {
  const minuten = (Date.parse(vertrek) - nu) / 60_000;
  return minuten <= LIVE_VOOR_MIN && minuten >= -LIVE_NA_MIN;
}

export function statusTekst({ stand, afstandKm }: Treinstatus): string {
  const afstand = afstandKm?.toLocaleString('nl-NL');
  switch (stand) {
    case 'op-station':
      return 'Staat op het station';
    case 'dichtbij':
      return afstand ? `Bijna op het station, nog ongeveer ${afstand} km` : 'Bijna op het station';
    case 'onderweg':
      return `Onderweg, ongeveer ${afstand} km van het station`;
    case 'vertrokken':
      return 'Vertrokken';
    case 'onbekend':
      return 'Positie nu onbekend';
  }
}
