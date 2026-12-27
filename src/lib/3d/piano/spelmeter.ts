import type { Optreden, Slot } from '../publiek/typen';

/** Zo lang is het stil voordat je echt gestopt bent. */
const STIL_S = 2.5;
/** Zo lang, met zoveel tonen en zoveel verschillende toetsen, heb je echt iets gespeeld. */
const [ECHT_S, ECHT_TONEN, ECHT_TOETSEN] = [12, 16, 4];
/** Na zoveel eigen spel gaan mensen luisteren. */
const TREKT_S = 3;
/** Wie een liedje na zo lang afbreekt, krijgt nog een voorzichtig klapje. */
const EVEN_S = 8;

/** Houdt bij of er echt gespeeld wordt en wanneer het af is, zodat er niet na drie losse noten wordt geklapt. */
export function maakSpelmeter() {
  let [tijd, stilte, tonen, lied]: [number, number, number, number | null] = [0, 0, 0, null];
  const toetsen = new Set<number>();
  let slot: Slot | null = null;
  const sluit = (hoe: Slot['hoe']) => void (slot = { nr: (slot?.nr ?? 0) + 1, hoe });
  function wis() {
    [tijd, stilte, tonen] = [0, 0, 0];
    toetsen.clear();
  }
  function eindEigenSpel() {
    if (tijd >= ECHT_S && tonen >= ECHT_TONEN && toetsen.size >= ECHT_TOETSEN) sluit('vol');
    wis();
  }
  function stopLied() {
    if (lied !== null && lied >= EVEN_S) sluit('voorzichtig');
    lied = null;
    wis();
  }
  return {
    beginLied: () => void [stopLied(), (lied = 0)],
    /** Het liedje is helemaal gespeeld. */
    liedAf() {
      lied = null;
      wis();
      sluit('vol');
    },
    stopLied,
    /** Je drukt zelf een toets in; tijdens een liedje hoort dat bij het liedje. */
    toets(toets: number) {
      if (lied !== null) return;
      tonen += 1;
      stilte = 0;
      toetsen.add(toets);
    },
    /** Opgestaan of weggelopen. */
    stop: () => (lied === null ? eindEigenSpel() : stopLied()),
    /** `speelt` is of er nu een liedje loopt; valt dat weg zonder dat het af was, dan is het afgebroken. */
    ververs(sec: number, speelt = lied !== null) {
      if (lied !== null && !speelt) stopLied();
      if (lied !== null) lied += sec;
      else if (tonen > 0) {
        stilte += sec;
        if (stilte > STIL_S) eindEigenSpel();
        else tijd += sec;
      }
    },
    optreden: {
      speelt: () => lied !== null || (tijd > TREKT_S && toetsen.size >= ECHT_TOETSEN),
      slot: () => slot,
    } satisfies Omit<Optreden, 'plek'>,
  };
}
