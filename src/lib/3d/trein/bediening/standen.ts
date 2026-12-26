interface Beweging {
  nu: number;
  doel: number;
  perSec: number;
  /** Wat er gebeurt als hij er is. */
  dan?: () => void;
}

/** Alle dingen die kunnen bewegen of aangaan, elk als getal van 0 tot 1 dat rustig naar zijn doel loopt. */
export function maakStanden() {
  const alle = new Map<string, Beweging>();
  const gewijzigd = new Set<string>();

  function naar(naam: string, doel: number, sec = 0, dan?: () => void) {
    const nu = alle.get(naam)?.nu ?? 0;
    alle.set(naam, { nu: sec > 0 ? nu : doel, doel, perSec: sec > 0 ? 1 / sec : Infinity, dan });
    gewijzigd.add(naam);
  }

  return {
    naar,
    van: (naam: string) => alle.get(naam)?.nu ?? 0,
    doelVan: (naam: string) => alle.get(naam)?.doel ?? 0,
    /** Loopt van 0 naar 1 en begint daarna weer bij 0, zoals een kraan die even loopt. */
    puls(naam: string, sec: number, dan?: () => void) {
      naar(naam, 0);
      naar(naam, 1, sec, () => {
        naar(naam, 0);
        dan?.();
      });
    },
    loopt: (naam: string) => {
      const beweging = alle.get(naam);
      return beweging !== undefined && beweging.nu !== beweging.doel;
    },
    bezig: () => [...alle.values()].some(({ nu, doel }) => nu !== doel),
    stap(sec: number) {
      for (const [naam, beweging] of [...alle]) {
        const { nu, doel, perSec, dan } = beweging;
        if (nu === doel) continue;
        const ver = perSec * sec;
        beweging.nu = Math.abs(doel - nu) <= ver ? doel : nu + Math.sign(doel - nu) * ver;
        gewijzigd.add(naam);
        if (beweging.nu !== doel) continue;
        beweging.dan = undefined;
        dan?.();
      }
    },
    /** Wat er sinds de vorige keer veranderd is; alleen dat hoeft opnieuw getekend. */
    neemWijzigingen(): string[] {
      const namen = [...gewijzigd];
      gewijzigd.clear();
      return namen;
    },
  };
}

export type Standen = ReturnType<typeof maakStanden>;
