/** Onthoudt wat er straks weer weg moet, ook als het bouwen halverwege misgaat. */
export function maakOpruimlijst() {
  const lijst: (() => void)[] = [];
  return {
    bewaar<T extends { opruimen: () => void }>(deel: T): T {
      lijst.unshift(deel.opruimen);
      return deel;
    },
    opruimen: () => lijst.splice(0).forEach((ruim) => ruim()),
  };
}

export type Opruimlijst = ReturnType<typeof maakOpruimlijst>;
