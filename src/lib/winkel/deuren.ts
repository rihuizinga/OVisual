/** Seconden dat een deur open blijft als niemand meer iets pakt. */
const OPEN_SEC = 7;
const [OPEN_PER_SEC, DICHT_PER_SEC, DROOG_PER_SEC] = [2.2, 1.1, 0.07];

interface Deur {
  /** 0 is dicht, 1 is helemaal open. */
  stand: number;
  nog: number;
  /** Condens op het glas, van 0 tot 1: komt na het openen en trekt langzaam weg. */
  damp: number;
}

/** Glazen deuren van koelingen en luikjes: gaan open als je trekt en vallen vanzelf weer dicht. */
export function maakDeuren(ids: readonly string[]) {
  const deuren = new Map(ids.map((id): [string, Deur] => [id, { stand: 0, nog: 0, damp: 0 }]));
  return {
    ids,
    bestaat: (id: string) => deuren.has(id),
    /** `sec` is hoelang hij open blijft; wie nog kiest krijgt langer de tijd. */
    open(id: string, sec = OPEN_SEC) {
      const deur = deuren.get(id);
      if (deur) deur.nog = Math.max(deur.nog, sec);
    },
    dicht(id: string) {
      const deur = deuren.get(id);
      if (deur) deur.nog = 0;
    },
    /** Ver genoeg open om iets te pakken, of bezig open te gaan. */
    isOpen: (id: string) => (deuren.get(id)?.nog ?? 0) > 0,
    stand: (id: string) => deuren.get(id)?.stand ?? 0,
    damp: (id: string) => deuren.get(id)?.damp ?? 0,
    /** Geeft terug of er iets bewoog. */
    tik(sec: number): boolean {
      let beweegt = false;
      for (const deur of deuren.values()) {
        const doel = deur.nog > 0 ? 1 : 0;
        if (deur.stand === doel && !deur.damp && !doel) continue;
        beweegt = true;
        deur.nog = Math.max(0, deur.nog - sec);
        deur.stand = doel ? Math.min(1, deur.stand + sec * OPEN_PER_SEC) : Math.max(0, deur.stand - sec * DICHT_PER_SEC);
        deur.damp = deur.stand > 0.5 ? 1 : Math.max(0, deur.damp - sec * DROOG_PER_SEC);
      }
      return beweegt;
    },
  };
}

export type Deuren = ReturnType<typeof maakDeuren>;
