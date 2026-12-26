import { afstandKm } from '@/lib/afstand';
import type { Coordinaat, Plattegrond } from '@/services/ov/types';
import { zelfdeSpoor } from '@/lib/spoor';

/** Binnen een station wijkt gps vaak tientallen meters af; dan zou een pijl je de verkeerde kant op sturen. */
export const TE_ONZEKER_M = 60;
const ER_BIJNA_M = 30;
const IN_DE_BUURT_M = 3000;

export type Aanwijzing =
  | { soort: 'zoeken' | 'onzeker' | 'bijna' | 'ver' }
  | { soort: 'pijl'; /** Graden met de klok mee vanaf recht vooruit. */ hoek: number; meters: number };

/** Graden vanaf het noorden, met de klok mee. */
export function koersNaar(van: Coordinaat, naar: Coordinaat): number {
  const oost = (naar.lng - van.lng) * Math.cos((van.lat * Math.PI) / 180);
  return ((Math.atan2(oost, naar.lat - van.lat) * 180) / Math.PI + 360) % 360;
}

interface Gegevens {
  plek: (Coordinaat & { nauwkeurigheid: number }) | null;
  /** Kijkrichting in graden; null zonder bruikbaar kompas. */
  koers: number | null;
  doel: Coordinaat;
}

export function bepaalAanwijzing({ plek, koers, doel }: Gegevens): Aanwijzing {
  if (!plek) return { soort: 'zoeken' };
  const meters = afstandKm(plek, doel) * 1000;
  if (meters > IN_DE_BUURT_M) return { soort: 'ver' };
  if (plek.nauwkeurigheid > TE_ONZEKER_M) return { soort: 'onzeker' };
  if (meters < Math.max(ER_BIJNA_M, plek.nauwkeurigheid)) return { soort: 'bijna' };
  if (koers === null) return { soort: 'zoeken' };
  const hoek = ((koersNaar(plek, doel) - koers + 540) % 360) - 180;
  return { soort: 'pijl', hoek, meters: Math.round(meters / 10) * 10 };
}

const KANTEN: [number, string][] = [[25, 'Rechtdoor'], [70, 'Schuin naar'], [130, 'Naar'], [181, 'Draai je om']];

/** Hetzelfde als de pijl, maar in woorden. */
export function inWoorden(aanwijzing: Aanwijzing, spoor: string): { kop: string; uitleg: string } {
  switch (aanwijzing.soort) {
    case 'zoeken':
      return { kop: 'Even zoeken waar je bent', uitleg: 'Houd je telefoon rechtop en draai rustig rond.' };
    case 'onzeker':
      return { kop: `Volg de borden naar spoor ${spoor}`, uitleg: 'Je plek is hier niet precies genoeg voor een pijl.' };
    case 'bijna':
      return { kop: 'Je bent er bijna', uitleg: `Zoek het bord met spoor ${spoor}.` };
    case 'ver':
      return { kop: 'Je bent nog niet bij het station', uitleg: 'De pijl verschijnt als je in de buurt bent.' };
    case 'pijl': {
      const woord = KANTEN.find(([grens]) => Math.abs(aanwijzing.hoek) < grens)![1];
      const kant = woord.endsWith('aar') ? `${woord} ${aanwijzing.hoek < 0 ? 'links' : 'rechts'}` : woord;
      return { kop: kant, uitleg: `Spoor ${spoor} is ongeveer ${aanwijzing.meters} meter hiervandaan.` };
    }
  }
}

export function plekVanSpoor({ nummers }: Plattegrond, spoor: string): Coordinaat | null {
  return nummers.find(({ soort, nummer }) => soort === 'trein' && zelfdeSpoor(spoor, nummer))?.plek ?? null;
}
