import { minutenTussen } from '@/lib/nederlandseTijd';
import type { Etappe, Reis, Reisopties } from '@/services/ov/types';

export interface Overstap {
  halte: string;
  minuten: number;
}

const ritten = (reis: Reis): Etappe[] => reis.etappes.filter((etappe) => etappe.soort !== 'lopen');

export function overstappen(reis: Reis): Overstap[] {
  return ritten(reis)
    .slice(1)
    .map((volgende, i) => ({
      halte: volgende.vertrek.halte,
      minuten: minutenTussen(ritten(reis)[i]!.aankomst.verwacht, volgende.vertrek.verwacht),
    }));
}

/** Eerlijk melden welke wensen de huidige databron nog niet (helemaal) aankan. */
export function beperkingen({ vervoer, zonderTrappen, extraOverstaptijd }: Reisopties): string[] {
  return [
    vervoer.length > 1 && 'Je ziet alleen treinreizen. Bus, tram en metro volgen.',
    zonderTrappen && 'NS zoekt een toegankelijke reis. Controleer zelf of de liften werken.',
    extraOverstaptijd && 'Gezocht met 10 minuten extra overstaptijd.',
  ].filter((tekst) => typeof tekst === 'string');
}
