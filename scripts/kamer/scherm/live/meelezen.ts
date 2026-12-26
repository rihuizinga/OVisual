/** Het stukje van de database dat we gebruiken. Alles kan ontbreken: dan blijft de pagina een foto. */
export interface Momentopname {
  id?: string;
  exists: boolean;
  data: () => unknown;
}
export interface Lijstopname {
  docs: Momentopname[];
  metadata?: { fromCache?: boolean };
}
interface Lijst {
  onSnapshot: (nieuw: (opname: Lijstopname) => void, fout: () => void) => unknown;
}
export interface Database {
  doc: (pad: string) => {
    onSnapshot: (nieuw: (opname: Momentopname) => void, fout: () => void) => unknown;
    set: (gegevens: object) => Promise<unknown>;
  };
  collection: (pad: string) => Lijst & { where: (veld: string, hoe: string, waarde: unknown) => Lijst };
}
declare global {
  interface Window {
    claude?: { use?: (naam: string) => Promise<unknown> };
  }
}

/** Vraagt de database. Kan lang duren en `null` zijn; de pagina wacht er nooit op. */
export async function zoekDatabase(): Promise<Database | null> {
  try {
    return ((await window.claude?.use?.('db')) as Database | null | undefined) ?? null;
  } catch {
    return null;
  }
}

/** Luistert één keer naar de laatste stand. Lukt het niet, dan zegt de balk vanzelf hoe oud de stand is. */
export function leesMee(db: Database, nieuw: (gegevens: unknown) => void): void {
  try {
    db.doc('kamer/nu').onSnapshot(
      (opname) => {
        if (opname.exists) nieuw(opname.data());
      },
      () => undefined,
    );
  } catch {
    // Geen verbinding: niets te doen.
  }
}
