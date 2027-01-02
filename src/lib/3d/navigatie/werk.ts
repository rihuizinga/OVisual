/** Werk in kleine hapjes: na elke `yield` mag het even stilliggen tot het volgende beeld. */
export type Werk<T> = Generator<undefined, T, undefined>;

/** Doet al het werk in één keer. `tussendoor` hoort na elk hapje dat we nog bezig zijn. */
export function voltooi<T>(werk: Werk<T>, tussendoor?: () => void): T {
  let stap = werk.next();
  while (!stap.done) {
    tussendoor?.();
    stap = werk.next();
  }
  return stap.value;
}

/** Werkt hooguit `ms` milliseconden door. Geeft de uitkomst in een lijstje zodra het af is, en tot die tijd null. */
export function werkDoor<T>(werk: Werk<T>, ms: number): [T] | null {
  const tot = performance.now() + ms;
  do {
    const stap = werk.next();
    if (stap.done) return [stap.value];
  } while (performance.now() < tot);
  return null;
}

/** Als `flatMap`, maar na elke `hap` stuks mag het volgende beeld. */
export function* verzamel<V, U>(lijst: readonly V[], hap: number, doe: (een: V, nummer: number) => readonly U[]): Werk<U[]> {
  const uit: U[] = [];
  for (let i = 0; i < lijst.length; i++) {
    for (const een of doe(lijst[i]!, i)) uit.push(een);
    if ((i + 1) % hap === 0) yield;
  }
  return uit;
}

/**
 * Verdeelt de tijd van één beeld over meer wachtrijen. Samen krijgen ze hooguit `ms`; wie eerst mag, wisselt per beeld, zodat
 * niemand blijft wachten. Hadden ze elk hun eigen tijd, dan werd een druk beeld zes keer zo lang.
 */
export function maakVerdeler() {
  let eerste = 0;
  return (taken: readonly ((ms: number) => void)[], ms: number) => {
    const tot = performance.now() + ms;
    const begin = eerste++;
    for (let i = 0; i < taken.length; i++) {
      const over = tot - performance.now();
      if (over <= 0) return;
      taken[(begin + i) % taken.length]!(over);
    }
  };
}

/** Bij trage beelden mag het werk een deel van de echte beeldtijd gebruiken; anders duurt een vraag op een trage computer eindeloos. */
const DEEL_VRAAG = 0.3;
const DEEL_RUSTIG = 0.15;
/** Meer maakt een traag beeld zelf weer trager, en dan blijft het haperen. */
const HOOGSTENS_MS = 20;
const RUST_MS = 250;

/**
 * Hoeveel milliseconden er dit beeld gewerkt mag worden: minstens wat je vraagt, en meer als de beelden traag blijven komen.
 * Eén traag beeld telt niet: dan zou een hapering zichzelf herhalen.
 */
export function maakBeurt(): (ms: number, deel?: number) => number {
  let vorige = performance.now();
  let toen = 0;
  return (ms, deel = DEEL_RUSTIG) => {
    const nu = performance.now();
    const beeld = nu - vorige;
    const traag = Math.min(beeld, toen);
    [vorige, toen] = [nu, beeld];
    return Math.max(ms, Math.min(HOOGSTENS_MS, traag * deel));
  };
}

interface Klus<T> {
  begin: () => Werk<T>;
  klaar: (uitkomst: T) => void;
  mislukt: (fout: unknown) => void;
}

export interface Wereldstand {
  /** Gaat omhoog als er iets weggaat of in de weg komt: dan begint een lopende klus opnieuw. */
  anders: number;
  /** Gaat omhoog als er alleen vloer bij komt. Wat al gevonden is blijft goed; alleen "niets gevonden" telt dan niet. */
  erbij: number;
}

const verborgen = () => typeof document !== 'undefined' && document.hidden;

/**
 * Werk voor als niemand iets vraagt. Pas als de wereld een poosje hetzelfde is, want anders is het voor niets;
 * en niet als niemand kijkt.
 */
function maakVooruit(stand: Readonly<Wereldstand>, begin: () => Werk<void>) {
  let gezien = { ...stand };
  let sinds = performance.now();
  let werk: Werk<void> | null = begin();
  return (tot: number) => {
    if (gezien.anders !== stand.anders || gezien.erbij !== stand.erbij) [gezien, sinds, werk] = [{ ...stand }, performance.now(), begin()];
    if (verborgen() || performance.now() - sinds < RUST_MS) return;
    while (werk && performance.now() < tot) if (werk.next().done) werk = null;
  };
}

/** Wachtrij van klussen, één tegelijk. `vooruit` is werk voor als er geen vraag wacht. */
export function maakWerkrij<T>(stand: Readonly<Wereldstand>, vooruit: () => Werk<void> = function* niets() {}) {
  const rij: Klus<T | null>[] = [];
  const beurt = maakBeurt();
  const werkVooruit = maakVooruit(stand, vooruit);
  let lopend: { werk: Werk<T | null>; bij: Wereldstand } | null = null;

  return {
    vraag: (begin: () => Werk<T | null>): Promise<T | null> =>
      new Promise((klaar, mislukt) => rij.push({ begin, klaar, mislukt })),
    /** Werkt ongeveer `ms` milliseconden door, of langer als de beelden toch al traag komen. */
    werk(ms: number): void {
      const tot = performance.now() + beurt(ms, rij.length > 0 ? DEEL_VRAAG : DEEL_RUSTIG);
      if (rij.length === 0) return werkVooruit(tot);
      while (rij.length > 0 && performance.now() < tot) {
        const klus = rij[0]!;
        if (lopend?.bij.anders !== stand.anders) lopend = { werk: klus.begin(), bij: { ...stand } };
        try {
          const stap = lopend.werk.next();
          if (!stap.done) continue;
          if (stap.value === null && lopend.bij.erbij !== stand.erbij) {
            lopend = null;
            continue;
          }
          klus.klaar(stap.value);
        } catch (fout) {
          klus.mislukt(fout);
        }
        rij.shift();
        lopend = null;
      }
    },
  };
}
