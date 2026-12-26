import { zelfdeSpoor } from '@/lib/spoor';
import type { Coordinaat, Vertrek } from '@/services/ov/types';
import { inBeeldOm } from './haltedienst';

/** Zo lang van tevoren laden we de trein, zodat hij klaar is als hij in beeld komt. */
const LAAD_S = 40;
/** Langer geleden hoeft hij niet meer te komen. */
const TE_LAAT_S = 20;

export interface Komend {
  vertrek: Vertrek;
  spoor: string;
  /** Waar hij heen rijdt; bepaalt de kant van de neus. */
  richting: Coordinaat;
}

/** Rijrichting van een trein, desnoods van een andere trein op hetzelfde spoor. Null als die nergens uit blijkt. */
export function richtingVan(vertrek: Vertrek, alle: readonly Vertrek[]): Coordinaat | null {
  if (vertrek.richting) return vertrek.richting;
  return alle.find(({ spoor, richting }) => richting && spoor && spoor === vertrek.spoor)?.richting ?? null;
}

/** Treinen die nu geladen moeten worden: hoogstens één per vrij spoor. Zonder spoor of richting tonen we niets. */
export function kiesTreinen(alle: readonly Vertrek[], nu: number, isBezet: (spoor: string) => boolean): Komend[] {
  const uit: Komend[] = [];
  const opTijd = [...alle].sort((a, b) => a.verwacht.localeCompare(b.verwacht));
  for (const vertrek of opTijd) {
    const { spoor, vervalt } = vertrek;
    const om = Date.parse(vertrek.verwacht);
    if (!spoor || vervalt || nu > om + TE_LAAT_S * 1000 || nu < inBeeldOm(om) - LAAD_S * 1000) continue;
    const richting = richtingVan(vertrek, alle);
    if (!richting || isBezet(spoor) || uit.some((een) => zelfdeSpoor(een.spoor, spoor))) continue;
    uit.push({ vertrek, spoor, richting });
  }
  return uit;
}
