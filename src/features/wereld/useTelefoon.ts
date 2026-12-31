import { useEffect, useRef } from 'react';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';

/** Zo lang zie je je personage de telefoon pakken; daarna staat de wereld stil. */
const PAK_MS = 700;

type Pauzeerbaar = Pick<Wereld, 'pauzeer'> & { gebruik: Pick<Wereld['gebruik'], 'pakTelefoon'> };

/** Kijk je op je telefoon, dan wacht de wereld op je. Tijdens het laden niet: dan bouwt hij juist door, achter je telefoon. */
export function useTelefoon(wereld: Pauzeerbaar | null, klaar: boolean, aan: boolean, kaartOpen = false) {
  /** De wereld die we stilzetten. Een nieuwe wereld staat nooit stil, en een opgeruimde mag niet meer verder. */
  const stil = useRef<Pauzeerbaar | null>(null);
  useEffect(() => {
    if (!wereld || !klaar) return;
    if (kaartOpen) {
      stil.current = wereld;
      wereld.pauzeer(true);
      return;
    }
    if (!aan) {
      if (stil.current === wereld) wereld.pauzeer(false);
      stil.current = null;
      return;
    }
    wereld.gebruik.pakTelefoon();
    const klok = setTimeout(() => {
      stil.current = wereld;
      wereld.pauzeer(true);
    }, PAK_MS);
    return () => clearTimeout(klok);
  }, [wereld, klaar, aan, kaartOpen]);
}
