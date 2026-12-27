/** Onthoudt wat er straks weer weg moet, ook als het bouwen halverwege misgaat. */
export function maakOpruimlijst() {
  const lijst: (() => void)[] = [];
  return {
    bewaar<T extends { opruimen: () => void }>(deel: T): T {
      lijst.unshift(deel.opruimen);
      return deel;
    },
    /** Ruimt dit deel nu al op, en straks niet nog eens. */
    eerder({ opruimen }: { opruimen: () => void }) {
      const plek = lijst.indexOf(opruimen);
      if (plek >= 0) lijst.splice(plek, 1)[0]!();
    },
    opruimen: () => lijst.splice(0).forEach((ruim) => ruim()),
  };
}

export type Opruimlijst = ReturnType<typeof maakOpruimlijst>;
