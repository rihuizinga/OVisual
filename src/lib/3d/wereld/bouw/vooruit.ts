import { maakBeurt, type Werk } from '@/lib/3d/navigatie/werk';
import type { MagMee, Volgende } from '@/lib/3d/trein/meerijden/meereis';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';

/** Zoveel milliseconden per beeld bouwen we aan het volgende station; meer zou je merken. */
const WERK_MS = 6;
/** Lukt het niet, dan proberen we het na een tijdje nog eens; tot die tijd wacht de trein. */
const OPNIEUW_MS = 20_000;
/** Vraagt geen trein er meer om, dan ben je uitgestapt. Het station is te groot om voor niets te bewaren. */
const BEWAAR_MS = 5000;

interface Klaar {
  kent: (spoor: string) => boolean;
  /** Elk beeld zolang het klaarstaat, om gebouwen te blijven laden. */
  ververs: () => void;
  opruimen: () => void;
}

/** Zet het volgende station vast klaar terwijl jij in de trein zit, in kleine hapjes zodat het beeld niet hapert. */
export function maakVooruit<T extends Klaar>(
  haal: (volgende: Volgende) => Promise<Stationsgegevens | null>, bouw: (gegevens: Stationsgegevens) => Werk<T>,
) {
  let [code, mislukt]: [string | null, number] = [null, -Infinity];
  let [gevraagd, vorigBeeld] = [0, performance.now()];
  let werk: Werk<T> | null = null;
  let klaar: T | null = null;
  const beurt = maakBeurt();

  function gaMis(fout: unknown) {
    console.warn('Het volgende station lukt nu niet', fout);
    [werk, code, mislukt] = [null, null, performance.now()];
  }

  function wis() {
    klaar?.opruimen();
    // Een half station ruimt zichzelf op.
    werk?.return(undefined as never);
    [werk, klaar, code] = [null, null, null];
  }

  function begin(volgende: Volgende) {
    wis();
    code = volgende.code;
    haal(volgende).then((gegevens) => {
      if (code !== volgende.code) return;
      if (!gegevens) return gaMis(new Error(`Geen kaart van ${volgende.naam}`));
      werk = bouw(gegevens);
    }, gaMis);
  }

  return {
    /** Kan de trein hierheen? De eerste keer beginnen we met bouwen; het antwoord is ja of nooit zodra het station er staat. */
    vraag(volgende: Volgende): ReturnType<MagMee> {
      gevraagd = performance.now();
      if (volgende.code !== code && performance.now() - mislukt > OPNIEUW_MS) begin(volgende);
      if (code !== volgende.code || !klaar) return false;
      return klaar.kent(volgende.spoor) || 'nooit';
    },
    /** Het station dat klaarstaat, of null als het nog niet af is. */
    klaar: () => klaar,
    /** `rijdt`: je bent onderweg naar dit station; dan vraagt niemand er meer om, maar heb je het straks nodig. */
    ververs(rijdt: boolean) {
      const nu = performance.now();
      // Stond de app op de achtergrond, dan vroeg er ook niemand; dat telt niet als uitstappen.
      if (rijdt || nu - vorigBeeld > BEWAAR_MS / 2) gevraagd = nu;
      vorigBeeld = nu;
      if (code && performance.now() - gevraagd > BEWAAR_MS) wis();
      klaar?.ververs();
      if (!werk) return;
      const tot = performance.now() + beurt(WERK_MS);
      try {
        do {
          const stap: IteratorResult<undefined, T> = werk.next();
          if (stap.done) [klaar, werk] = [stap.value, null];
        } while (werk && performance.now() < tot);
      } catch (fout) {
        gaMis(fout);
      }
    },
    /** Je bent er: het station is nu van de wereld. */
    neem(): T | null {
      const deel = klaar;
      [klaar, code] = [null, null];
      return deel;
    },
    opruimen: wis,
  };
}

export type Vooruit<T extends Klaar> = ReturnType<typeof maakVooruit<T>>;
