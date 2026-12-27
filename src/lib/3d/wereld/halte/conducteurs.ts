import type * as THREE from 'three';
import { CONDUCTEURS, conducteurVan } from '@/lib/3d/personage/conducteur';
import { maakPersonages, type Personages } from '@/lib/3d/personage/personages';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import type { Houding, Plaats } from '../typen';

/** Waar een conducteur staat die even niet nodig is. */
const WEG: Houding = { x: 0, y: -50, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };

/** Wie bij welke trein hoort: dezelfde als straks binnen langskomt, tenzij die al bij een andere trein staat. */
export function maakRolverdeling() {
  let bezet = new Map<Haltetrein, number>();
  return (treinen: readonly Haltetrein[]): (Houding | null)[] => {
    const er = treinen.filter(({ conducteur }) => conducteur);
    bezet = new Map([...bezet].filter(([trein]) => er.includes(trein)));
    const rollen = new Array<Houding | null>(CONDUCTEURS).fill(null);
    for (const halte of er) {
      const nummer = halte.trein.conducteur?.nummer ?? 0;
      const kansen = Array.from({ length: CONDUCTEURS }, (_, i) => (nummer + i) % CONDUCTEURS);
      const rol = bezet.get(halte) ?? kansen.find((kans) => ![...bezet.values()].includes(kans));
      if (rol === undefined) continue;
      bezet.set(halte, rol);
      rollen[rol] = halte.conducteur;
    }
    return rollen;
  };
}

/** Tekent de conducteurs op het perron. */
export function tekenConducteurs(groep: THREE.Group) {
  let mensen: Personages | null = null;
  const verdeel = maakRolverdeling();
  return {
    toon(treinen: readonly Haltetrein[], sec: number, oog: Plaats) {
      const rollen = verdeel(treinen);
      const iemand = rollen.some(Boolean);
      if (!mensen && !iemand) return;
      if (!mensen) {
        mensen = maakPersonages(rollen.map((_, nummer) => conducteurVan(nummer)));
        groep.add(mensen.groep);
      }
      for (const [i, houding] of rollen.entries()) mensen.zet(i, houding ?? WEG, sec);
      mensen.klaar(oog);
      mensen.groep.visible = iemand;
    },
    opruimen: () => mensen?.opruimen(),
  };
}
