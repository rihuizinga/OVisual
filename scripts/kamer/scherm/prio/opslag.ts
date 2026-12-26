import { GEEN_KEUZE, type Keuze, keurKeuze } from '../../logica/prio.ts';
import type { Database } from '../live/meelezen.ts';

export type Melding = 'stil' | 'bezig' | 'bewaard' | 'mislukt';
/** `zoekt`: nog geen antwoord. `nee`: hier kan niets bewaard worden. */
export type Toegang = 'zoekt' | 'ja' | 'nee';

interface Vak {
  keuze: Keuze;
  melding: Melding;
  /** Er is een wijziging die nog niet in de database staat. */
  open: boolean;
  onderweg: boolean;
}

/** Schrijft tot alles in de database staat. Wat er tijdens het schrijven bij kwam, gaat in één keer mee. */
async function schrijfLeeg(db: Database, sleutel: string, vak: Vak): Promise<boolean> {
  while (vak.open) {
    vak.open = false;
    try {
      await db.doc(`prio/${sleutel}`).set(structuredClone(vak.keuze));
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * Bewaart de keuzes van de eigenaar. De lijst verandert meteen; de database volgt, met per rol hoogstens één
 * schrijfactie tegelijk. Zolang er iets openstaat, wint de keuze op het scherm van wat er binnenkomt.
 */
export function maakOpslag(bijNieuws: (sleutel?: string) => void) {
  const vakken = new Map<string, Vak>();
  let db: Database | null = null;
  let toegang: Toegang = 'zoekt';

  function vak(sleutel: string): Vak {
    if (!vakken.has(sleutel)) vakken.set(sleutel, { keuze: GEEN_KEUZE, melding: 'stil', open: false, onderweg: false });
    return vakken.get(sleutel)!;
  }

  async function schrijf(sleutel: string): Promise<void> {
    const deze = vak(sleutel);
    if (deze.onderweg || !db) return;
    deze.onderweg = true;
    deze.melding = 'bezig';
    bijNieuws(sleutel);
    const gelukt = await schrijfLeeg(db, sleutel, deze);
    if (!gelukt) deze.open = true;
    deze.onderweg = false;
    deze.melding = gelukt ? 'bewaard' : 'mislukt';
    bijNieuws(sleutel);
  }

  function ontvang(sleutel: string, gegevens: unknown): void {
    const keuze = keurKeuze(gegevens);
    const deze = vak(sleutel);
    if (!keuze || deze.open || deze.onderweg || keuze.gewijzigd < deze.keuze.gewijzigd) return;
    deze.keuze = keuze;
  }

  function sluit(): void {
    toegang = 'nee';
    db = null;
    bijNieuws();
  }

  return {
    lees: (sleutel: string): Readonly<Vak> => vak(sleutel),
    toegang: () => toegang,
    /** Pas als de database echt antwoordde mag er geschreven worden, anders wist een lege lijst oude wensen. */
    verbind(nieuweDb: Database | null): void {
      if (!nieuweDb) return sluit();
      db = nieuweDb;
      try {
        db.collection('prio').onSnapshot(({ docs, metadata }) => {
          for (const deel of docs) if (deel.id && deel.exists) ontvang(deel.id, deel.data());
          if (!metadata?.fromCache) toegang = 'ja';
          bijNieuws();
        }, sluit);
      } catch {
        sluit();
      }
    },
    kies(sleutel: string, maak: (keuze: Keuze) => Keuze): void {
      const deze = vak(sleutel);
      deze.keuze = { ...maak(deze.keuze), gewijzigd: new Date().toISOString() };
      deze.open = true;
      bijNieuws(sleutel);
      void schrijf(sleutel);
    },
    opnieuw: (sleutel: string) => void schrijf(sleutel),
  };
}
export type Opslag = ReturnType<typeof maakOpslag>;
