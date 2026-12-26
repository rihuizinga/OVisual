interface Plek {
  x: number;
  z: number;
}

/** Twee mensen naast elkaar bij een schap. */
const TUSSEN_M = 0.55;

/** Wie waar staat of naartoe loopt, zodat niemand door een ander heen gaat staan. */
export function maakPlaatsen() {
  const bezet = new Map<string, Plek>();
  const vrij = (wie: string, { x, z }: Plek) =>
    [...bezet].every(([ander, plek]) => ander === wie || Math.hypot(plek.x - x, plek.z - z) >= TUSSEN_M);
  return {
    vrij,
    claim(wie: string, plek: Plek): boolean {
      if (!vrij(wie, plek)) return false;
      bezet.set(wie, { x: plek.x, z: plek.z });
      return true;
    },
    /** De speler vraagt niets: die staat er gewoon. */
    zet: (wie: string, plek: Plek) => void bezet.set(wie, { x: plek.x, z: plek.z }),
    los: (wie: string) => void bezet.delete(wie),
  };
}
