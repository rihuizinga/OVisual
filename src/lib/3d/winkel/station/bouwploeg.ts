import { maakAf, werkEven, type Werk } from '../werk';

export interface Klus {
  /** Lager gaat voor. */
  rang: number;
  /** Hoeveel meter de speler ervandaan is: bij gelijke rang gaat het dichtste voor. */
  ver: () => number;
  werk: Werk<void>;
}

/** Zo ver vooruit bouwen we. Wat verder weg is, wacht tot je in de buurt komt. */
const LAAD_M = 60;

/** Doet klussen één voor één, elk beeld een klein stukje, zodat je ondertussen gewoon doorloopt. */
export function maakBouwploeg(klussen: readonly Klus[]) {
  const over = [...klussen];
  let bezig: Klus | null = null;

  function kies(tot: number): Klus | null {
    const [eerste] = over
      .map((klus) => ({ klus, rang: klus.rang, ver: klus.ver() }))
      .filter(({ ver }) => ver < tot)
      .sort((a, b) => a.rang - b.rang || a.ver - b.ver);
    if (!eerste) return null;
    over.splice(over.indexOf(eerste.klus), 1);
    return eerste.klus;
  }

  /** Maakt af waar we mee bezig zijn: een half gebouwde winkel kun je ook niet opruimen. */
  function rondAf() {
    if (bezig) maakAf(bezig.werk);
    bezig = null;
  }

  return {
    /** Werkt hoogstens ongeveer `ms` milliseconden verder. */
    werk(ms: number) {
      const tot = performance.now() + ms;
      do {
        bezig ??= kies(LAAD_M);
        if (!bezig) return;
        if (werkEven(bezig.werk, tot - performance.now())) bezig = null;
      } while (performance.now() < tot);
    },
    rondAf,
    /** Er komt niets meer bij. */
    stop() {
      rondAf();
      over.length = 0;
    },
    /** Alles nu, ook wat ver weg is. */
    maakAf() {
      rondAf();
      while ((bezig = kies(Infinity))) rondAf();
    },
    /** Is er in de buurt nog iets te doen? */
    bezig: () => bezig !== null || over.some(({ ver }) => ver() < LAAD_M),
  };
}
