import { klok, minutenTussen } from '@/lib/nederlandseTijd';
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

/** Eén zin voor schermlezers, zodat een kaart niet als losse getallen klinkt. */
export function beschrijf(reis: Reis): string {
  const vertrek = reis.etappes[0]!.vertrek;
  const aankomst = reis.etappes.at(-1)!.aankomst;
  const keer = reis.overstappen === 0 ? 'zonder overstap' : `${reis.overstappen} keer overstappen`;
  return `Vertrek ${klok(vertrek.gepland)}, aankomst ${klok(aankomst.gepland)}, ${reis.duurMinuten} minuten, ${keer}`;
}

/** Eerlijk melden welke wensen de huidige databron nog niet (helemaal) aankan. */
export function beperkingen({ vervoer, zonderTrappen, extraOverstaptijd }: Reisopties): string[] {
  return [
    vervoer.length > 1 && 'Je ziet alleen treinreizen. Bus, tram en metro volgen.',
    zonderTrappen && 'NS zoekt een toegankelijke reis. Controleer zelf of de liften werken.',
    extraOverstaptijd && 'Gezocht met 10 minuten extra overstaptijd.',
  ].filter((tekst) => typeof tekst === 'string');
}
