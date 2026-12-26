/** Eén rij voor alle kassa's, met zoveel plekken als er op de vloer passen. Zo staat er nooit iemand door een ander heen. */
export function maakRij(plekken: number) {
  let rij: string[] = [];
  return {
    /** Je plek in de rij vanaf 0, of null als de rij vol is. */
    sluitAan(wie: string): number | null {
      const plek = rij.indexOf(wie);
      if (plek >= 0) return plek;
      if (rij.length >= plekken) return null;
      rij = [...rij, wie];
      return rij.length - 1;
    },
    plek: (wie: string) => {
      const plek = rij.indexOf(wie);
      return plek < 0 ? null : plek;
    },
    voorste: () => rij[0] ?? null,
    lengte: () => rij.length,
    verlaat(wie: string) {
      rij = rij.filter((een) => een !== wie);
    },
  };
}

export type Rij = ReturnType<typeof maakRij>;
