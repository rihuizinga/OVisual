/** Eén vak op een schap: één product, een paar naast elkaar en achter elkaar. */
export interface Voorraadvak {
  id: string;
  product: string;
  /** Zoveel passen erin. */
  ruimte: number;
  /** Hoeveel er bij het openen al weg is; anders ligt het vol. */
  weg?: number;
}

/** Wat er nog ligt. Alleen personeel vult bij. */
export function maakVoorraad(vakken: readonly Voorraadvak[]) {
  const stand = new Map(vakken.map((vak) => [vak.id, { ...vak, aantal: vak.ruimte - (vak.weg ?? 0) }]));
  let versie = 0;

  function wijzig(id: string, verschil: number): boolean {
    const vak = stand.get(id);
    if (!vak || vak.aantal + verschil < 0 || vak.aantal + verschil > vak.ruimte) return false;
    vak.aantal += verschil;
    versie++;
    return true;
  }

  return {
    aantal: (id: string) => stand.get(id)?.aantal ?? 0,
    ruimte: (id: string) => stand.get(id)?.ruimte ?? 0,
    product: (id: string) => stand.get(id)?.product ?? null,
    pak: (id: string) => wijzig(id, -1),
    /** Lukt niet als het vak intussen vol is. */
    legTerug: (id: string) => wijzig(id, 1),
    /** Legt er hoogstens `aantal` bij en zegt hoeveel dat er werden. */
    vulBij(id: string, aantal: number): number {
      const erbij = Math.min(aantal, (stand.get(id)?.ruimte ?? 0) - (stand.get(id)?.aantal ?? 0));
      return erbij > 0 && wijzig(id, erbij) ? erbij : 0;
    },
    /** Het vak dat het hardst bijgevuld moet worden, of null als alles er goed bij ligt. */
    leegste(onder = 0.6): string | null {
      const deel = ({ aantal, ruimte }: { aantal: number; ruimte: number }) => aantal / ruimte;
      const leeg = [...stand.values()].filter((vak) => deel(vak) < onder).sort((a, b) => deel(a) - deel(b));
      return leeg[0]?.id ?? null;
    },
    /** Verandert zodra er iets gepakt of bijgelegd is; dan tekent het schap opnieuw. */
    versie: () => versie,
  };
}

export type Voorraad = ReturnType<typeof maakVoorraad>;
