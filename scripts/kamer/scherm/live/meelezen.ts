/** Het stukje van de database dat we gebruiken. Alles kan ontbreken: dan blijft de pagina een foto. */
interface Momentopname {
  exists: boolean;
  data: () => unknown;
}
interface Database {
  doc: (pad: string) => { onSnapshot: (nieuw: (opname: Momentopname) => void, fout: () => void) => unknown };
}
declare global {
  interface Window {
    claude?: { use?: (naam: string) => Promise<unknown> };
  }
}

/** Luistert één keer naar de laatste stand. Wacht nergens op en maakt nooit iets stuk als het niet kan. */
export async function leesMee(nieuw: (gegevens: unknown) => void): Promise<void> {
  try {
    const db = (await window.claude?.use?.('db')) as Database | null | undefined;
    db?.doc('kamer/nu').onSnapshot(
      (opname) => {
        if (opname.exists) nieuw(opname.data());
      },
      () => undefined,
    );
  } catch {
    // Geen database: de balk zegt dan vanzelf hoe oud de stand is.
  }
}
