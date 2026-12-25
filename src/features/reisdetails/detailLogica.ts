import { minutenTussen } from '@/lib/nederlandseTijd';
import type { Etappe, Treinstatus } from '@/services/ov/types';

const KRAP_MINUTEN = 5;
const LIVE_VOOR_MIN = 120;
const LIVE_NA_MIN = 30;

export interface Overstapinfo {
  minuten: number;
  oordeel: 'gemist' | 'krap' | 'ruim';
}

export function overstapinfo(aankomst: Etappe, vertrek: Etappe): Overstapinfo {
  const minuten = minutenTussen(aankomst.aankomst.verwacht, vertrek.vertrek.verwacht);
  return { minuten, oordeel: minuten < 0 ? 'gemist' : minuten < KRAP_MINUTEN ? 'krap' : 'ruim' };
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
