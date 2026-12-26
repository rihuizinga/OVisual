/** Wachtrij waarin het ding met de laagste waarde vooraan staat. */
export function maakRij<T>() {
  const rij: { ding: T; waarde: number }[] = [];
  return {
    leeg: () => rij.length === 0,
    voegToe(ding: T, waarde: number) {
      let i = rij.length;
      while (i > 0) {
        const ouder = (i - 1) >> 1;
        if (rij[ouder]!.waarde <= waarde) break;
        rij[i] = rij[ouder]!;
        i = ouder;
      }
      rij[i] = { ding, waarde };
    },
    neem(): T {
      const eerste = rij[0]!.ding;
      const laatste = rij.pop()!;
      const n = rij.length;
      if (n === 0) return eerste;
      let i = 0;
      for (;;) {
        let kind = 2 * i + 1;
        if (kind >= n) break;
        if (kind + 1 < n && rij[kind + 1]!.waarde < rij[kind]!.waarde) kind++;
        if (rij[kind]!.waarde >= laatste.waarde) break;
        rij[i] = rij[kind]!;
        i = kind;
      }
      rij[i] = laatste;
      return eerste;
    },
  };
}
